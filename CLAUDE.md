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

## 环境信息

- Codex CLI：v0.133.0，ChatGPT 订阅认证，模型 `gpt-5.5`
- 微信开发者工具：本地需另装
- 工作目录路径含中文，工具命令里用引号包起来即可
