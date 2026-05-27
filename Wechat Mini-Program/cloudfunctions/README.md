# 云函数与数据库手动设置

1. 在微信开发者工具打开云开发控制台。
2. 创建三个数据库集合：`users`、`families` 和 `todos`。
3. 在 `users` 集合为 `openid` 添加唯一索引。
4. 在 `families` 集合为 `inviteCode` 添加唯一索引。
5. 在 `todos` 集合添加普通索引 `idx_familyId_dueDate`：`familyId` 升序，`dueDate` 升序。
6. 在 `todos` 集合添加普通索引 `idx_familyId_status`：`familyId` 升序，`status` 升序。
7. 在微信开发者工具中分别右键 `login`、`family` 和 `todos` 云函数，选择“上传并部署：云端安装依赖”。

## aiParse 部署

1. 右键 `cloudfunctions/aiParse`，选择“上传并部署：云端安装依赖”（推荐）。
2. 在微信开发者工具进入“云开发控制台” → “云函数” → `aiParse` → “配置” → “环境变量”。
3. 添加 `ARK_API_KEY = 你的火山方舟 API Key`（从 https://console.volcengine.com/ark 复制）。
4. 注意：API Key 永远只配在云函数环境变量里，不要写进代码或上传到 git。
