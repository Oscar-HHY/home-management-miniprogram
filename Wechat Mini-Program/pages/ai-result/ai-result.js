const { categories, byKey } = require('../../utils/categories')

function defaultParsed(text = '') {
  return {
    title: text.slice(0, 20),
    category: 'parents',
    dueDate: '',
    location: '',
    notes: '',
    peopleHint: ''
  }
}

function normalizeParsed(parsed, text = '') {
  const fallback = defaultParsed(text)
  const data = parsed || {}
  const category = byKey[data.category] ? data.category : 'parents'

  return {
    title: data.title || fallback.title,
    category,
    dueDate: data.dueDate || '',
    location: data.location || '',
    notes: data.notes || '',
    peopleHint: data.peopleHint || ''
  }
}

Page({
  data: {
    originalText: '',
    parseText: '',
    parsed: defaultParsed(),
    categoryLabel: byKey.parents.label,
    saving: false,
    reparsing: false,
    categoriesMap: byKey
  },

  onLoad() {
    const app = getApp()
    const input = app.globalData.aiParseInput

    if (!input || !input.text) {
      wx.showToast({
        title: '缺少整理内容',
        icon: 'none'
      })
      wx.navigateBack()
      return
    }

    const parsed = normalizeParsed(input.parsed, input.text)
    this.setData({
      originalText: input.text,
      parseText: input.parseText || input.text,
      parsed,
      categoryLabel: byKey[parsed.category].label
    })
  },

  onTitleInput(e) {
    this.setData({ 'parsed.title': e.detail.value })
  },

  onPickCategory() {
    wx.showActionSheet({
      itemList: categories.map((item) => item.label),
      success: (res) => {
        const item = categories[res.tapIndex]
        if (!item) {
          return
        }
        this.setData({
          'parsed.category': item.key,
          categoryLabel: item.label
        })
      }
    })
  },

  onPickDueDate(e) {
    this.setData({ 'parsed.dueDate': e.detail.value })
  },

  onLocationInput(e) {
    this.setData({ 'parsed.location': e.detail.value })
  },

  onNotesInput(e) {
    this.setData({ 'parsed.notes': e.detail.value })
  },

  onPeopleHintInput(e) {
    this.setData({ 'parsed.peopleHint': e.detail.value })
  },

  onReparse() {
    if (this.data.reparsing) {
      return
    }

    this.setData({ reparsing: true })
    wx.cloud.callFunction({
      name: 'aiParse',
      data: {
        text: this.data.parseText || this.data.originalText
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '重新整理失败',
            icon: 'none'
          })
          return
        }

        const parsed = normalizeParsed(result.data, this.data.originalText)
        this.setData({
          parsed,
          categoryLabel: byKey[parsed.category].label
        })
      },
      fail: () => {
        wx.showToast({
          title: '重新整理失败',
          icon: 'none'
        })
      },
      complete: () => {
        this.setData({ reparsing: false })
      }
    })
  },

  onSave() {
    const parsed = this.data.parsed
    const title = (parsed.title || '').trim()

    if (!title) {
      wx.showToast({
        title: '请输入标题',
        icon: 'none'
      })
      return
    }
    if (this.data.saving) {
      return
    }

    const peopleHint = (parsed.peopleHint || '').trim()
    const notes = (parsed.notes || '').trim()
    const combinedNotes = notes + (peopleHint ? `\n涉及: ${peopleHint}` : '')

    this.setData({ saving: true })
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'create',
        todo: {
          title,
          category: parsed.category,
          dueDate: parsed.dueDate || '',
          location: parsed.location || '',
          notes: combinedNotes,
          source: 'text-ai',
          members: []
        }
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '保存失败',
            icon: 'none'
          })
          return
        }

        wx.redirectTo({
          url: `/pages/todo-detail/todo-detail?id=${result.data._id}`
        })
      },
      fail: () => {
        wx.showToast({
          title: '保存失败',
          icon: 'none'
        })
      },
      complete: () => {
        this.setData({ saving: false })
      }
    })
  }
})
