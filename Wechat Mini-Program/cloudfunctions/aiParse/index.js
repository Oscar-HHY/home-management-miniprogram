const cloud = require('wx-server-sdk')
const OpenAI = require('openai')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const categories = ['parents', 'children', 'bills', 'docs', 'maintenance']

function getFallback(text) {
  return {
    title: text.slice(0, 20),
    category: 'parents',
    dueDate: '',
    location: '',
    notes: text,
    peopleHint: ''
  }
}

function normalizeParsed(parsed, text) {
  const fallback = getFallback(text)
  const data = parsed && typeof parsed === 'object' ? parsed : {}
  const category = categories.includes(data.category) ? data.category : 'parents'

  return {
    title: data.title || fallback.title,
    category,
    dueDate: data.dueDate || '',
    location: data.location || '',
    notes: data.notes || '',
    peopleHint: data.peopleHint || ''
  }
}

function parseJsonContent(content, text) {
  try {
    return normalizeParsed(JSON.parse(content), text)
  } catch (err) {
    try {
      const stripped = content.replace(/```json?|```/g, '').trim()
      return normalizeParsed(JSON.parse(stripped), text)
    } catch (stripErr) {
      return getFallback(text)
    }
  }
}

exports.main = async (event) => {
  if (event.action === 'ping') {
    const https = require('https')
    function test(hostname, path = '/') {
      return new Promise((resolve) => {
        const req = https.request({
          hostname, port: 443, path, method: 'GET', timeout: 5000
        }, (res) => resolve({ ok: true, status: res.statusCode }))
        req.on('error', (err) => resolve({ ok: false, error: err.message, code: err.code }))
        req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'timeout-5s' }) })
        req.end()
      })
    }
    const [baidu, arkRoot, arkApi] = await Promise.all([
      test('www.baidu.com'),
      test('ark.cn-beijing.volces.com'),
      test('ark.cn-beijing.volces.com', '/api/coding/v3/models')
    ])
    return { code: 0, data: { baidu, arkRoot, arkApi }, msg: 'ping done' }
  }

  if (event.action === 'rawcall') {
    const https = require('https')
    const model = event.model || 'ark-code-latest'
    const body = JSON.stringify({
      model,
      messages: [{ role: 'user', content: '说"你好"两个字即可' }],
      max_tokens: 20
    })
    return new Promise((resolve) => {
      const req = https.request({
        hostname: 'ark.cn-beijing.volces.com',
        port: 443,
        path: '/api/coding/v3/chat/completions',
        method: 'POST',
        timeout: 12000,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          'Authorization': 'Bearer ' + (process.env.ARK_API_KEY || '')
        }
      }, (res) => {
        let data = ''
        res.on('data', (chunk) => { data += chunk })
        res.on('end', () => resolve({
          code: 0,
          msg: 'rawcall done',
          data: { status: res.statusCode, body: data.slice(0, 1500) }
        }))
      })
      req.on('error', (err) => resolve({ code: 1, msg: 'request error', data: { error: err.message, errcode: err.code } }))
      req.on('timeout', () => { req.destroy(); resolve({ code: 2, msg: 'timeout-12s', data: { model } }) })
      req.write(body)
      req.end()
    })
  }

  const text = (event.text || '').trim()
  if (!text) {
    return { code: 1, msg: '请输入内容' }
  }

  if (!process.env.ARK_API_KEY) {
    return { code: 5, msg: '后端未配置 API Key' }
  }

  const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)
  const systemPrompt = `你是"家里事"小程序的家庭待办整理助手。用户用自然语言描述一件家里的事（中文），你需要整理成结构化 JSON。

严格按以下 JSON 格式输出（不要 markdown 代码块、不要额外文字）：
{
  "title": "简洁的待办标题，6-20 字",
  "category": "parents 或 children 或 bills 或 docs 或 maintenance 之一",
  "dueDate": "YYYY-MM-DD 格式，没有就空字符串",
  "location": "地点名称，没有就空字符串",
  "notes": "额外信息/提醒/物品/注意事项，没有就空字符串",
  "peopleHint": "涉及家人（妈妈/爸爸/孩子/爱人等），逗号分隔，没有就空字符串"
}

分类含义：
- parents: 父母健康（看医生、体检、买药、复查、护理）
- children: 孩子教育（接送、家长会、培训、学校活动、缴学费）
- bills: 缴费保险（水电、物业、保险、税费、贷款、罚单）
- docs: 证件资料（户口、身份证、护照、证明、续签、签证）
- maintenance: 家庭维修（家电、装修、清洁、修理、安装）

今天是 ${today}。"今天"、"明天"、"后天"、"下周三" 等以今天为基准换算成具体日期。
直接输出 JSON。`

  try {
    const client = new OpenAI({
      baseURL: 'https://ark.cn-beijing.volces.com/api/coding/v3',
      apiKey: process.env.ARK_API_KEY,
      timeout: 15000,
      maxRetries: 0
    })
    const response = await client.chat.completions.create({
      model: 'ark-code-latest',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text }
      ]
    })
    const content = response.choices[0].message.content || ''
    const parsed = parseJsonContent(content, text)

    return { code: 0, data: parsed, msg: 'ok' }
  } catch (err) {
    console.error('aiParse error:', err)
    const detail = err && (err.message || err.toString()) || 'unknown error'
    const status = err && err.status
    return {
      code: 6,
      msg: 'AI 解析失败: ' + (status ? '[' + status + '] ' : '') + detail,
      data: getFallback(text)
    }
  }
}
