# AGENT.md

给在本仓库里写代码的 AI 代理（以及未来的自己）看的工作手册。README 面向使用者，这里面向修改者。

## 一句话

OpenPlural 是一个**零依赖、本地优先**的多体（Tulpa / Plural）记录工具。源码按文件拆开（`index.html` + `css/*.css` + `js/*.js`，多文件部署也能直接跑），另有一个零依赖脚本把它们内联成单文件 `dist/index.html`（由 GitHub Actions 自动构建），数据只存 `localStorage`，只有用户手动点 Gist 备份时才访问 `api.github.com`。

## 快速开始

```bash
git clone git@github.com:Rainy1211/OpenPlural.git
cd OpenPlural
python3 -m http.server 8080     # 或 npx serve .
# 打开 http://localhost:8080 —— 跑的就是多文件源码，改完刷新即可

# 需要单文件版本时（零依赖，只用 node 标准库）
node scripts/build-single-file.js          # → dist/index.html
node scripts/build-single-file.js out.html # 自定义输出路径
```

开发时不需要构建步骤：直接改 `css/` / `js/`，刷新页面即可。没有测试框架、没有 lint 配置。**验证靠手动冒烟测试**，见文末清单。

> `dist/index.html` 是构建产物，已被 `.gitignore` 忽略，由 GitHub Actions（`.github/workflows/build.yml`）在 push / PR 时生成并作为 artifact 上传，打 `v*` tag 时自动附到 Release。

> 本地用 `file://` 打开也能跑，但 `crypto.subtle` 通常不可用：Gist 加密会隐藏、主密码哈希退化为纯 JS 实现（哈希值一致，不会锁死）。

## 文件结构

| 路径 | 说明 |
| --- | --- |
| `index.html` | 只有 HTML 骨架：`<head>` 的 meta / favicon、5 个 `<link rel="stylesheet">`、`#app` / `#modalRoot` / `#toastRoot` / `#importFile`、27 个 `<script src>`。**不要在这里写实现** |
| `css/base.css` | CSS 变量（含深色模式令牌）、reset、`body` 背景 |
| `css/layout.css` | 通用控件（按钮 / 输入 / 字段）、头像、外壳（侧栏、顶栏、视图容器、chip） |
| `css/views.css` | 聊天、页面卡片、成员 / 前台 / 待办 / 笔记 / Gist / 色板 |
| `css/overlays.css` | 欢迎页、解锁页、弹窗、toast |
| `css/responsive.css` | `@media` 断点、`prefers-reduced-motion`、`prefers-color-scheme: dark` |
| `js/constants.js` | `STORE_KEY` / `SCHEMA_VERSION` / `NAV` / `TITLES` / `ICONS` |
| `js/state.js` | `state`、`auth`、`locked`、`ui` 四个全局声明 |
| `js/utils.js` | `uid` / `esc` / `icon` / 时间与颜色工具 / `storageSizeText` |
| `js/password.js` | PBKDF2 哈希（WebCrypto + 纯 JS 双实现） |
| `js/store.js` | `newState` / `sanitizeState` / `persist` / `loadState` |
| `js/ui.js` | `toast` / `showModal` / `closeModal` / `confirmDialog` / `promptDialog` |
| `js/validate.js` | `validateBundle` |
| `js/render-*.js` | 按视图拆分的渲染函数（shell / chat / members / fronting / todos / notes / data / screens / root） |
| `js/auth.js` | 锁定、解锁、主密码设置与变更 |
| `js/members.js` `js/todos.js` `js/notes.js` `js/chat.js` `js/fronting.js` | 各视图的业务动作（增删改、切前台等） |
| `js/io.js` | 导入 / 导出 / 合并 / 覆盖 / 清空 |
| `js/gist.js` | GitHub Gist 备份（token、上传、恢复、加密、同步） |
| `js/onboarding.js` | 欢迎页创建系统、从 Gist 导入 |
| `js/events.js` | 全局事件委托（click / change / submit / input / keydown / storage）与 `handleAction` |
| `js/init.js` | 启动流程（加载 auth、`loadState`、首次 `render`） |
| `scripts/build-single-file.js` | 把多文件内联成单文件的零依赖构建脚本 |
| `.github/workflows/build.yml` | CI：语法检查 → 构建单文件 → 自检 → 上传 artifact / 附 Release |
| `README.md` | 面向用户的功能与数据说明。**改动用户可见行为时必须同步** |
| `LICENSE` | MIT |
| `AGENTS.md` | 本文件 |

**加载方式（重要）**：所有 `js/*.js` 都是**普通脚本**（不是 ES module），按 `index.html` 中的顺序依次执行，共享同一个全局作用域（相当于原先 IIFE 内部）。每个文件都以 `'use strict';` 开头，因此仍然受严格模式约束。新增文件时：

1. 在 `js/` 下建文件，以 `'use strict';` 开头；
2. 在 `index.html` 里按依赖顺序加 `<script src="...">`；
3. 在 `scripts/build-single-file.js` 里**不需要**登记——它按 `index.html` 的标签自动内联。

因为共享作用域，**不要**在任何拆出的文件里再包一层 IIFE 或改用 `import/export`，也不要重复声明同名顶层 `var` / `function`（会互相覆盖）。

## 架构（必须遵守的形状）

两个全局对象，没有其他状态：

- `state` —— 唯一业务数据，序列化后就是 `localStorage['openplural.data.v1']`，也是导出 JSON 的主体。
- `ui` —— 纯界面态（当前视图 `view`、发言身份 `speakerId`、草稿、弹窗配置、笔记筛选、待办输入框、工具页 tab `toolsTab`、窄屏抽屉开关 `sidebarOpen`、Gist 忙碌标记等）。**`ui` 绝不持久化。**

数据流固定为：

```
用户操作 → data-action 事件委托 → handleAction(action, el) → 改 state → persist() → render()
```

- `render()` 每次都整块重建 `#app` 的 DOM，并由它自己保存/恢复滚动位置。不要引入增量 diff，也不要手工 patch 局部节点。
- 所有可点击元素走 `data-action="xxx"`（必要时带 `data-id` / `data-view`），由 `document.addEventListener('click', ...)` → `handleAction` 的 `switch` 分发。新增动作 = 加一个 `case` + 对应函数，不要各处零散绑 `onclick`。
- 其余全局监听：`change`（表单控件）、`submit`、`input`（实时筛选/字数）、`keydown`（Esc 关闭弹窗、Enter 发送等）、`storage`（多标签页同步）、`fileInput` 的 `change`。
- 弹窗统一走 `showModal(cfg)` / `closeModal()`，快捷封装 `showAlert` / `confirmDialog` / `promptDialog`。危险操作（删除成员、清空全部数据、覆盖导入、公开 gist 回传）必须保留「输入名称二次确认」或两步弹窗，这是本产品的既定习惯，不要为了省事换成普通 `confirm()`。

## 数据契约

`schemaVersion` 当前为 `4`（`SCHEMA_VERSION` 常量）。键名 `openplural.data.v1` 保持不变以兼容旧数据。

```js
{
  app: 'OpenPlural',
  schemaVersion: 2,
  exportedAt, createdAt, updatedAt,          // ISO 8601
  settings: { systemName },
  fronting: { memberIds: [], memberId: null, logId: null, startTime: null },
  members:    [{ id, name, color, role, avatar, group, pronouns, createdAt }],
  messages:   [{ id, memberId, text, createdAt }],
  frontingLogs: [{ id, memberIds: [], memberId, startTime, endTime|null, note }],
  diary:      [{ id, authorId, date, title, content, createdAt, updatedAt }]
}
```

关键不变量：

1. **前台是多人模型**：`fronting.memberIds` 是真相，`memberId` 只是「首位」兼容字段（旧数据无 `memberIds` 时按 `memberId` 兜底，见 `frontingIds()` / `logMemberIds()`）。写入新记录请同时写两者。语义分两路：`toggleFronting()` 换一组人 = 关旧记录 + 开新记录（任何时刻最多一条进行中记录）；`addFrontingKeepingRecord()` = Ctrl/⌘ + 点击，并入当前记录不断开。
2. **任何时刻最多一条未结束的前台记录**：`endTime === null` 的那条必须与 `fronting.logId` 对应，否则 `sanitizeState()` 会把 `fronting` 清空。
3. **允许悬空引用**：`messages[].memberId`、`frontingLogs[].memberIds`、`diary[].authorId` 可以指向已删除成员，显示为「已移除成员」。导入校验**不要**要求引用完整。
4. **日记强制跟随前台**：有人在前台时，日记列表 `diaryFiltered()` 强制筛选前台成员，筛选框锁定；无人在前台才允许自定义作者筛选与「已移除成员」筛选。
5. 删除成员时保留其历史记录，同步从 `state.fronting` 中摘除该 id（`dropFrontingMember()`）。
6. 成员元数据 `pronouns` / `group` 只用于展示（成员卡片、前台页），真源是成员对象上的这两个字段；`pronouns` 一律过 `normPronouns()`，显示一律走 `pronounsText()` / `memberPronounsText()`，不要在别处手拼 `kind` 判断。

### 校验与迁移（改数据必看）

- `sanitizeState()` 是所有内存数据的**唯一规整入口**（字段类型纠正、id 去重、前台一致性）。任何新增字段都要在这里补默认值与类型纠正，否则导入/旧数据/多标签页同步会出现 `undefined`。
- `validateBundle(b)` 是导出前与导入时共用的严格校验（结构、`schemaVersion` 1/2、id 唯一性）。修复它即可同时修好两条路径，不要复制一份。
- `normalizeBundle()` / `integrateBundle(mode)` 处理 v1 迁移补 `diary: []`、合并（按 id 保留现有版本，仅补缺）与覆盖。合并时若本地无进行中前台，会接管导入文件中未结束的记录（`adoptFronting()`）。
- 升 schema 的正确做法：`SCHEMA_VERSION` +1 → `sanitizeState` 补字段 → `validateBundle` 接受上一版本并在 `normalizeBundle` 里补迁移 → README 数据说明同步。

## 主密码与 Gist（安全相关，改动需谨慎）

- 主密码**只做访问控制，不加密 localStorage**。哈希体：`{ v:1, algo:'pbkdf2-sha256', iter:150000, salt, hash, createdAt, updatedAt }`，存 `openplural.auth.v1`。WebCrypto 可用走 `crypto.subtle`，否则走同一算法的纯 JS 实现（`pbkdf2Js`），两条路径必须保持**哈希一致**，否则环境切换会导致用户把自己锁在外面。
- 每次加载页面默认锁定（`locked = !!auth`）。
- Gist 访问只经 `ghFetch(path, opts, token)`（`https://api.github.com` + `Accept: application/vnd.github+json` + `X-GitHub-Api-Version: 2022-11-28`），错误统一由 `gistErrorText()` 转成人话，401/403/404/422 都要有明确文案，不要吞错。
- token 存 cookie `openplural_gist_token`（30 天），cookie 不可用时退回 `localStorage['openplural.gist.token.v1']` 并提示；**token 绝不进导出 JSON**。
- 可选加密仅在 `crypto.subtle` 存在时提供（AES-GCM + PBKDF2-SHA256，主密码只在内存 `ui.gistPass`，不落盘）。**不要自己手写 AES**；无 `crypto.subtle` 时应隐藏选项并明示备份为明文。
- 绑定/恢复的是 public gist 时，上传与同步回传前必须弹窗确认。
- 上传时把旧文件名置空，gist 内只保留最新一份备份；文件名 `openplural-v2-<YYYYMMDD-HHmmss>.json`。

## 代码约定

- **ES5 风格 + `var` + `function`**，不用箭头函数、`let/const`、模板字符串、解构、class。仅 `async/await` 与 `await` 出现在 Gist/密码相关函数里（既有的、必要的例外）。
- HTML 一律用字符串拼接，动态内容必须过 `esc()`；属性里放 id 也要 `esc()`。`innerHTML` 是唯一渲染手段，所以**任何未转义的用户输入都是 XSS**。
- 图标走内联 SVG 的 `icon(name, cls)` 与 `ICONS` 表，不引外部 CDN / 字体 / 图标库，不引入任何依赖。保持「页面本身零外部资源请求」——外部资源只有仓库内的 `css/*.css` 与 `js/*.js`，且必须都是相对路径（这样多文件部署和 `file://` 都能跑）。
- 依赖顺序：`constants` → `state` → `utils` → … → `init` 在 `index.html` 里是固定的；新文件插到它依赖的定义之后、使用它的文件之前。运行期才调用的函数不受顺序限制（函数声明会提升）。
- 颜色：主色 `#4998e3`（组件、链接、非前台成员信息），强调色 `#b82866`（主按钮、danger 用 `btn-danger`），成员色取 `PALETTE` 或用户输入并过 `normColor()`。
- 时间格式统一走 `nowIso()` / `fmtDateTime()` / `dayLabel()` / `durationText()`，不要在各处手拼日期。
- 文案是中文、克制、说明后果（例：「这条记录正在进行中，删除后会同时结束当前前台」）。报错要让用户知道下一步该做什么。
- 响应式断点 820px：桌面左侧导航；窄屏没有底部标签栏，侧栏变成**悬浮抽屉**（默认 `translateX(-100%)`，`ui.sidebarOpen` 为真时 `.app.sidebar-open` 展开，另有 `.sidebar-mask` 遮罩层，`z-index` 高于内容）。新增视图只需补 `NAV` 与 `viewHtml()`，桌面/窄屏共用同一套导航 DOM，不要再写第二套 `tab-item`。
- `persist()` 之后必须 `render()`（或 `closeModal(); render()`），否则界面与状态脱节。

## 已知边界

- 无后端、无账号、无自动同步；多设备协作只能靠手动 Gist 拉/推。
- 拆分后是 27 个 `<script>`（多文件部署），需要单文件分发时用 `node scripts/build-single-file.js` 产出 `dist/index.html`；CI 也会自动构建。多文件部署与单文件产物功能完全一致。
- `localStorage` 通常 5–10 MB 上限，`data:` URL 头像会显著吃配额。
- 数据损坏时原文会被备份到 `openplural.data.v1.corrupt` 而不是静默丢弃——改 `loadState()` 时保留这个行为。
- 主密码忘记只能清站点数据，没有找回路径。

## 提交前的手动冒烟清单

1. `python3 -m http.server` 打开页面：欢迎页可创建系统、可设置主密码，刷新后仍处于锁定态并能解锁。
2. 成员：增删改；删除时输入名称才启用确认按钮；删掉正在前台的人前台自动收敛。
3. 聊天：切换发言身份、Enter 发送 / Shift+Enter 换行、气泡靠右配色正确、删除消息。
4. 前台：单人切换、Ctrl/⌘ 点击并入当前记录、移出、结束、记录列表删除；刷新后前台状态与时长仍在。
5. 日记：新建/编辑/删除（输入日期确认）；有人在前台时筛选被锁定；搜索与「已移除成员」筛选生效。
6. 导入导出：导出 JSON → 另开无痕窗口导入（合并 / 覆盖各测一次）；用 `schemaVersion: 5` 的文件验证被拒绝且不写入任何数据。
7. 窄屏（≤820px，DevTools 设备模式）：顶栏最左侧导航按钮可展开悬浮侧栏（点遮罩收起）、聊天全宽、工具页 tab 变竖排列表正常。
8. 开两个标签页，一侧写入，另一侧跟随刷新。
9. 有 token 时：Gist 上传 → 列表 → 恢复预览 → 同步；无网络时错误文案明确（不要测真 public gist 写入）。

## 提交规范

- 提交信息沿用现有风格：祈使句、英文、首字母大写、无前缀标签（`Support multiple fronting members`、`Confirm before pushing to public gists`）。
- 一次提交只做一件事；纯格式/重排不要和功能混在一起。
- 改动数据或用户可见行为时，同一提交里更新 `README.md`（以及必要时的本文件）。
- 不要把真实 token、Gist id、个人数据、`localStorage` 导出内容提交进仓库。
- 远程走 SSH：`git@github.com:Rainy1211/OpenPlural.git`。

## 常见改动入口

| 想改什么 | 去哪 |
| --- | --- |
| 新增一个「页」 | `NAV` / `TITLES` / `shellHtml()` / `viewHtml()` / `handleAction` 的 `case 'go'`；导航只有一套（侧栏 / 窄屏抽屉共用），不要再写 `tab-item` |
| 新增一个「工具」tab | `TOOL_TABS`（`js/constants.js`）+ `toolsTabsHtml()` / `viewTools()`（`js/render-notes.js`）+ `ui.toolsTab` |
| 新按钮动效或交互 | `handleAction` 加 `case`，函数命名与现有动词一致（`open*` / `confirm*` / `do*`） |
| 新字段 | `newState()` → `sanitizeState()` → `validateBundle()` → `buildBundle()` → `normalizeBundle()` → README 表格；**新增数据字段要顺手 `SCHEMA_VERSION` +1**，`isSupportedVersion()` 接受 `1..SCHEMA_VERSION`，`loadState()` / `storage` 监听里按旧版本补默认值 |
| 导入/导出逻辑 | `buildBundle()` / `handleImportFile()` → `openImportStep1` → `openImportStep2` → `integrateBundle()` |
| Gist 行为 | `doGistPush` / `doGistList` / `doGistRestore` / `doGistSync`，网络层只碰 `ghFetch()` |
| 视觉与配色 | `css/base.css` 顶部的 CSS 自定义属性 + `PALETTE`；不要散落硬编码颜色 |
| 关于卡片 / 作者链接 | `js/render-data.js` 的 `aboutCardHtml()` + `js/constants.js` 的 `APP_AUTHORS` / `APP_REPO_URL`（作者与仓库地址只在这两处维护）|
| 深色模式 | `css/responsive.css` 末尾的 `@media (prefers-color-scheme: dark)` 块（只覆盖变量，别在组件里写死颜色） |
| 新增 JS 模块 | `js/<name>.js`（`'use strict';` 开头）+ `index.html` 里按顺序加 `<script src>` |
