# OpenPlural

本地优先的多体（Tulpa / Plural）记录工具。单个 `index.html`，双击即用，离线可用。

成员、聊天、前台记录与日记全部保存在浏览器 `localStorage` 里，默认不联网、不上传、无账号、无后端；只有你手动触发「Gist 备份」时才会访问 GitHub API。

---

## 定位

OpenPlural 面向多体系统（Tulpa 系统、median 系统、以及其他多成员共享一个生活场景的情况），提供几件最小但完整的事：

1. **成员是谁** —— 一个可维护的成员名册；
2. **谁说了什么** —— 按成员身份记录的聊天日志；
3. **此刻谁在** —— 简版前台（fronting）开关与时间线，支持多人同时在前台；
4. **谁写了什么** —— 按成员署名的日记（筛选 / 搜索）。

设计上刻意克制：默认不联网，没有后台自动同步；备份是你手动触发的 JSON 导出，或显式触发的 GitHub Gist 上传/恢复。数据是你自己的文件，你可以随手备份、随手带走、随手改。

## 功能

### 深色模式

- 页面会自动跟随系统的 `prefers-color-scheme`：系统开启深色模式时，界面自动切换为深色配色；系统切回浅色时，界面同步恢复，无需手动切换。

### 成员管理

- 增 / 删 / 改 / 查，成员字段：
  | 字段 | 类型 | 说明 |
  | --- | --- | --- |
  | `id` | string | 唯一标识（`crypto.randomUUID()`，旧浏览器回退到时间戳随机串） |
  | `name` | string | 显示名 |
  | `color` | string | 主题色，`#RRGGBB` |
  | `role` | string | 角色 / 备注，可空 |
  | `createdAt` | string | 创建时间，ISO 8601 |
  | `avatar` | string | 头像 URL，可空；为空时用「主题色底色 + 名字首字」 |
- 删除成员时，其历史消息、前台记录与日记保留，显示为「已移除成员」；若该成员正在前台，只会把它移出前台，其余前台成员继续保持当前记录（若原本只有它一人，则前台结束）。
- 删除成员需输入该成员名称才可确认；清空所有数据需输入系统名称确认，按钮在输入匹配前保持禁用。
- 头像加载失败自动回退到首字头像，不会出现破图。

### 聊天

- 常规聊天布局：日期分隔、作者头像、名字、时间、气泡；当前发言身份的聊天气泡靠右并使用其主题色。
- 消息框上方是一排成员头像（发言身份选择器），点一下即可切换「以谁的身份说话」。
- 消息作者名前缀：在前台的成员用其自身主题色，其余成员用主色 `#4998e3`，便于在长对话里区分「谁一直在场」。
- `Enter` 发送，`Shift + Enter` 换行，输入框随内容自动增高。
- 悬停消息可出现删除按钮（触屏设备常显，弱化显示）。

### 前台（简版）

- 支持**多人同时在前台**。在前台页点成员卡片即可「加入前台 / 移出前台」，自动生成一条 fronting log：
  | 字段 | 类型 | 说明 |
  | --- | --- | --- |
  | `id` | string | 唯一标识 |
  | `memberIds` | string[] | 这条记录的成员 id 列表 |
  | `memberId` | string | 兼容字段，等于 `memberIds[0]` |
  | `startTime` | string | 开始时间，ISO 8601 |
  | `endTime` | string \| null | 结束时间；`null` 表示仍在进行 |
  | `note` | string | 备注，可空 |
- 两种操作方式：
  - **点一下**：加入 / 移出该成员，并结束当前记录、为新的前台组合开始一条新记录（弹窗里会写明将结束谁、为谁开始）。
  - **按住 `Ctrl`（macOS 为 `⌘`）点击**：只把该成员并入当前记录，不断开上一条记录。
- 任何时刻最多只有一条进行中记录；「结束前台」会写入 `endTime`，此后无人前台。
- 顶栏常驻前台状态胶囊：显示全部前台成员的姓名与已前台时长，点开跳到前台页。
- 成员页的卡片上也有「加入前台 / 移出前台」快捷按钮，效果同前台页点一下。
- 前台记录列表按开始时间倒序，显示参与成员、起止时间与备注，可单条删除；删除进行中的记录会同时结束当前前台。

### 日记

- 按成员署名，字段：
  | 字段 | 类型 | 说明 |
  | --- | --- | --- |
  | `id` | string | 唯一标识 |
  | `authorId` | string | 对应成员 id；成员被删除后保留原值并显示为「已移除成员」 |
  | `date` | string | 日期，`YYYY-MM-DD` |
  | `title` | string | 标题，可空 |
  | `content` | string | 正文 |
  | `createdAt` / `updatedAt` | string | ISO 8601 |
- 新建 / 编辑 / 删除；删除需输入该篇日期二次确认（风格同成员删除）。
- 列表按日期倒序（同日按更新时间倒序），可按成员筛选（含「已移除成员」），可按标题 / 正文关键词搜索。
- **有人在前台时**：日记强制筛选到当前前台成员（多人同时在台则筛选这一组，筛选框锁定不可改，页头与工具栏明示；写日记默认署名取前台成员中的第一位），前台结束后恢复自定义筛选。
- 日记与聊天 / 前台共用同一份成员名册，但存储在独立的 `diary` 数组里，不与消息混在一起。

### Gist 备份（GitHub，手动触发）

- 位于「数据与设置」。使用 GitHub Personal Access Token（推荐 fine-grained，仅授予 **Gists: Read and write**）。
- token 存在本机 cookie（`openplural_gist_token`，30 天），可随时清除；若环境不允许写 cookie（如 `file://`），退回本机 `localStorage` 并明确提示。token 不会写进导出 JSON。
- 上传：创建 secret gist，或更新已绑定的 gist；文件名 `openplural-v2-<YYYYMMDD-HHmmss>.json`，内容为当前整包导出 JSON（更新时会把旧文件名置空，gist 里只留最新一份）。
- 恢复：支持输入 Gist ID / 链接，或列出自己账号下的备份；拉取后先展示预览（导出时间、schemaVersion、成员数、消息数、前台记录数、日记数），再进入「合并 / 覆盖」二次确认流程；确认导入后会自动绑定该 Gist（写入本机 `openplural.gist.v1`）作为之后同步的上下游（拉取 + 回传），不再需要手动重新绑定。
- 欢迎页也有「从 GitHub 导入」：输入 Gist ID / 链接 + 可选 token（secret gist 需要；填写的 token 存入本机 cookie），支持列出自己的备份、预览、解密，导入后同样自动绑定该 Gist。
- 同步（设置页与侧栏底部）：pull → merge → push；侧栏底部有备份时显示「已备份 / 变更 N 条」与同步按钮，无备份时显示「仅保存在本地」。
- 可选加密：仅当浏览器提供 `crypto.subtle` 时显示 AES-GCM 选项（PBKDF2-SHA256 派生密钥，主密码每次弹窗输入、不落盘）。无 `crypto.subtle`（典型如 `file://`）时不自写 AES，页面明确警告备份为明文。
- 安全提示：secret gist 只是不会被公开搜索或列在主页上，**不是绝对保险箱**；拿到链接或 token 的人都能读取内容。若绑定/恢复的是 **public（公开）gist**，上传与同步回传前会弹窗提醒并请求确认，备份列表与设置页也会标出「公开」。
- 网络错误、401 / 403 / 404 / 422 都会以明确文案弹出，不会被吞掉。

### 主密码

- 可选功能，在「数据与设置」中开启；欢迎页创建系统时也可以顺手设置。
- 锁定后只剩解锁页，需输入主密码才能回到应用；顶栏右上角有锁定按钮，手动锁定同样需要解锁。
- 每次打开页面（含刷新）均默认处于锁定状态。
- 密码只以加盐哈希保存在 `localStorage` 的 `openplural.auth.v1`：
  `{ v: 1, algo: "pbkdf2-sha256", iter: 150000, salt, hash, createdAt, updatedAt }`。
  优先使用 WebCrypto PBKDF2；不可用时用同算法的纯 JS 实现，两条路径哈希一致，不会因环境切换导致锁死。
- 「数据与设置」中可随时修改主密码（需先验证旧密码）或关闭主密码。
- 忘记主密码只能靠浏览器清除本站数据后重新开始。
- **边界**：主密码只控制界面访问，不加密 `localStorage` 里的数据——能直接读浏览器存储的人仍可看到明文内容。

### 导入 / 导出

- **导出**：整包 JSON，单文件，根字段 `schemaVersion` 固定为 `2`（含 `members` / `messages` / `fronting` / `frontingLogs` / `diary`）。导出前会对当前数据做完整校验，校验不通过则**不会**生成文件，并列出具体问题。
- **导入**：
  1. 解析 JSON；
  2. 校验 `schemaVersion`：只接受 `1`（旧版）与 `2`；缺失、类型错误或高于 `2` 都会中止并给出明确提示（例如「版本不兼容：文件 schemaVersion 为 3，当前应用仅支持 2。请更新应用后再导入。」）；
  3. 逐字段校验成员 / 消息 / 前台记录 / 日记的结构与 id 唯一性；v1 文件缺少 `diary` 时视为空数组；
  4. 第一步弹窗展示文件摘要（含 schemaVersion、成员 / 消息 / 前台记录 / 日记条数与导出时间）并选择「合并」或「覆盖」；
  5. **第二步弹窗二次确认**后才真正写入。
- **合并**：保留现有数据，按 `id` 去重，只补齐文件中缺少的记录；冲突的 id 一律保留现有版本。当前无进行中前台时，会尝试接管导入文件中未结束的前台记录。
- **覆盖**：清空当前系统的成员、消息、前台记录、日记后写入文件内容（弹窗中会写明将被清空的条数）。
- 版本不兼容 / 结构损坏时，导入直接失败，不会写入任何数据。
- 本地旧数据（`schemaVersion: 1`）在打开页面时自动迁移到 v2（补 `diary: []`）。

### 其他

- 欢迎页：创建系统（可顺手创建第一位成员）、从 JSON 备份导入，或从 GitHub Gist 导入（Gist ID / 链接 / 列出备份，支持 token 与加密备份）。
- 响应式：桌面为左侧导航 + 内容区；窄屏（≤820px）切换为底部标签栏 + 全宽聊天。
- 顶栏只保留当前前台状态与锁定按钮，导入 / 导出入口集中在「数据与设置」页。
- 多标签页同步：同一浏览器另一个标签页写入数据时，当前页面会跟随刷新。
- 数据损坏保护：本地数据无法解析或版本不兼容时，原始内容会被备份到 `localStorage` 的 `openplural.data.v1.corrupt`，不会被静默丢弃。

## 数据存储

- 唯一业务数据存储位置：`localStorage`，键名 `openplural.data.v1`（内容字段随 `schemaVersion` 升级，键名保持不变以保留旧数据）。
- 其他本机键名：`openplural.auth.v1`（主密码哈希）、`openplural.gist.v1`（Gist 绑定与上次备份元信息）、`openplural.gist.enc.v1`（加密开关偏好）、`openplural.gist.token.v1`（cookie 不可用时的 token 退回存储）；token 优先存 cookie `openplural_gist_token`。
- 除手动触发的 Gist 备份（`api.github.com`）外没有任何网络请求；页面本身也不引用任何外部 CDN、字体或图标库（图标为内联 SVG）。
- 清除浏览器站点数据 / 隐私模式关闭 → 数据丢失。**请定期导出备份。**
- 浏览器 `localStorage` 通常有 5–10 MB 上限；头像使用 `data:` URL 时会显著占用配额。

### 数据结构

```json
{
  "app": "OpenPlural",
  "schemaVersion": 2,
  "exportedAt": "2025-01-01T00:00:00.000Z",
  "settings": { "systemName": "OpenPlural" },
  "fronting": {
    "memberIds": ["uuid-or-empty"],
    "memberId": "uuid-or-null",
    "logId": "uuid-or-null",
    "startTime": "2025-01-01T00:00:00.000Z"
  },
  "members": [
    {
      "id": "uuid",
      "name": "Aster",
      "color": "#4998e3",
      "role": "主要负责对外沟通",
      "avatar": "",
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "messages": [
    {
      "id": "uuid",
      "memberId": "uuid",
      "text": "早上好。",
      "createdAt": "2025-01-01T00:00:00.000Z"
    }
  ],
  "frontingLogs": [
    {
      "id": "uuid",
      "memberIds": ["uuid"],
      "memberId": "uuid",
      "startTime": "2025-01-01T00:00:00.000Z",
      "endTime": null,
      "note": "主动出现"
    }
  ],
  "diary": [
    {
      "id": "uuid",
      "authorId": "uuid",
      "date": "2025-01-01",
      "title": "",
      "content": "今天…",
      "createdAt": "2025-01-01T00:00:00.000Z",
      "updatedAt": "2025-01-01T00:00:00.000Z"
    }
  ]
}
```

说明：

- `messages[].memberId` / `frontingLogs[].memberIds` / `diary[].authorId` 允许指向已被删除的成员（记录会保留并显示为「已移除成员」），因此导入时不校验引用完整性。
- 前台是多人模型：`fronting.memberIds` / `frontingLogs[].memberIds` 是权威字段，`memberId` 只是「首位」兼容字段（等于 `memberIds[0]`）。旧文件只有 `memberId` 时会自动按单人前台读取。
- `frontingLogs[].endTime === null` 表示该条记录仍在进行中；进行中的记录一定对应 `fronting.logId`。
- 手工编辑 JSON 时请保持 `schemaVersion: 2`（v1 旧文件仍可导入，缺 `diary` 视为空数组）与字段类型不变，否则导入会被校验拦下。
- Gist 备份若开启加密，文件内容是 `{ app, schemaVersion, enc: "AES-GCM", kdf: "PBKDF2-SHA256", iter, salt, iv, ciphertext, encryptedAt }` 信封，不是直接可导入的 bundle，需在应用内输入主密码解密。

## 使用

直接双击 `index.html`，或用任意静态服务器打开：

```bash
# 任选其一
python3 -m http.server 8080
npx serve .
```

然后访问 <http://localhost:8080>。

GitHub Pages：把 `index.html` 放在仓库根目录，在仓库 Settings → Pages 中选择分支根目录即可。

### 浏览器要求

桌面与移动端的现代浏览器（Chrome / Edge / Firefox / Safari，近两年版本）。依赖 `crypto.randomUUID`（有回退）、`Blob`、`localStorage`、CSS 自定义属性与 8 位十六进制颜色。`crypto.subtle` 仅影响「Gist 备份的可选加密」与主密码哈希的实现路径（不可用时主密码退化为同算法纯 JS 实现，两者哈希一致）。

## 开发

没有构建步骤、没有依赖、没有测试基建：

- 结构：单文件 `index.html`，内联 CSS 与原生 JS（IIFE，无框架）。
- 状态：一个 `state` 对象 + 一个 `ui` 对象，渲染为「整块重建 DOM + 事件委托」，逻辑集中在 `render()` 与 `handleAction()`。
- 配色：主色 `#4998e3`（组件、链接、非当前成员信息），强调色 `#b82866`（主按钮），其余为冷色衍生。

## 隐私

- 默认无网络请求，无遥测，无第三方脚本；只有你手动触发 Gist 备份 / 恢复 / 同步时才会向 `api.github.com` 发请求。
- 数据默认不出本机；备份文件（JSON 文件或 secret gist）由你自己保管，请注意其中包含你写下的全部内容。
- 若通过 GitHub Pages 托管，页面文件本身由 GitHub 提供，但数据仍只写入访问者的浏览器。

## License

MIT，见 [LICENSE](LICENSE)。
