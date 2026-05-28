# 家里事 · 家庭事务管家

家庭事务管理工具，主要载体是微信小程序，源码放在 `Wechat Mini-Program/`。

## 协作工作流（Claude × Codex）

本项目采用 **Claude 主架构 + Codex 执行 + Claude 审查** 的双 Agent 协作模式：

| 角色 | 谁 | 职责 |
|---|---|---|
| 架构师 | **Claude（你）** | 需求分析、方案设计、任务拆解、写明确的执行 prompt |
| 执行者 | **Codex CLI** | 按 prompt 完成具体编码（写文件、改文件） |
| 审查者 | **Claude（你）** | 读取 Codex 改动、检查正确性/风格/边界，必要时让它返工或直接修 |

### 派活给 Codex 的标准命令

```bash
codex exec --skip-git-repo-check --sandbox workspace-write "<明确的任务描述>" < /dev/null
```

要点：
- `--skip-git-repo-check`：本仓库 git 初始化后仍建议保留（避免子目录差异问题）
- `--sandbox workspace-write`：允许 Codex 在工作区写文件；只读探查用 `read-only`
- `< /dev/null`：阻止 Codex 读 stdin 卡住
- prompt 一定要写**具体文件路径 + 验收标准**，不要给模糊指令

### 审查动作（每次 Codex 跑完）

1. `git status` 看动了哪些文件
2. `git diff` 读改动
3. 不合预期 → 让 Codex 返工，或我直接 Edit 修
4. 满意 → 提交（仅当用户明确要求 commit 时）

## 项目约定

- 微信小程序代码统一放在 `Wechat Mini-Program/`
- 提交信息用中文，简洁说明改动
- 暂未引入 npm / 构建工具，先用原生小程序结构
- AppID：存于本地 `Wechat Mini-Program/project.config.json`（已 gitignore，不入库）
- 微信云开发环境 ID：`cloud1-d0gxrjpul5ffd6b68`
- 云数据库集合需手动创建：`users`（openid 唯一索引）、`families`（inviteCode 唯一索引）

## UI 决策（基于 Stitch 设计稿）

- 设计色板：主色 `#F26F4C`、辅助 `#2C5F7B`、背景 `#FAF7F2`、危险 `#BA1A1A`
- 底部 4 个 Tab 标签：**首页 / 分类 / 添加 / 我的**（最后一个用"我的"，不是"个人"）
- "添加"是**中间凸出的圆形主色按钮**——必须用 `custom-tab-bar` 自定义实现（原生不支持凸起样式）
- 分类详情页的待办卡片要显示**对应成员小头像**，标识"这是谁的事"
- 添加待办主页**不要再加自定义头部**（顶部图标行），保持页面间结构一致

## 目标用户

**核心人群：35-55 岁的中国家庭主力**（"三明治一代"——上有老下有小）

这条约束影响所有 UX 决策：
- 字号：正文 ≥ 32rpx，标题 ≥ 40rpx（老花眼起步年龄）
- 触控区域：≥ 88rpx（44pt 标准）
- 配色：高对比、避免饱和度过高的霓虹色
- 信息密度：低，每屏少量主要操作，认知负担小
- 交互：避开 trendy 模式（glassmorphism、隐藏汉堡菜单），用熟悉的 TabBar/卡片/列表
- 动效：克制，慢一点也无妨
- 文案：清晰直白，避免年轻互联网黑话

## AI 服务（阶段 5 用）

- 服务商：火山引擎 Coding Plan（月付订阅）
- API Key 名：`Coding_Plan`（不进 git / 不进对话，存云函数环境变量）
- Base URL（OpenAI 兼容）：`https://ark.cn-beijing.volces.com/api/coding/v3`
- 调用方式：云函数里用 `openai` npm 包，`baseURL` 改成上面这个
- 模型：Auto 自动路由
- 视觉模型当前 endpoint 不含，截图 OCR 需另接火山 OCR 服务

## 环境信息

- Codex CLI：v0.133.0，ChatGPT 订阅认证，模型 `gpt-5.5`
- 微信开发者工具：本地需另装，导入项目时**指向 `Wechat Mini-Program/` 子文件夹**
- 工作目录路径含中文，工具命令里用引号包起来即可
