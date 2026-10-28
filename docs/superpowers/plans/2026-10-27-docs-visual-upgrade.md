# Easemob 文档站视觉与动效整改实施文档

> 交付对象：负责实际修改代码的 AI 工程师（DeepSeek 或其他执行者）。
>
> 执行方式：本文档是唯一需求来源，不依赖任何外部对话。请按 Task 1 → Task 4 顺序直接实施，不要只输出建议或示例代码。每个 Task 都必须完成代码修改、测试和浏览器验收后再进入下一个 Task。

## 0. 给执行者的硬性指令

1. 工作目录是 `/Users/neohuang/Desktop/WorkCommonUse/UIKIT/easemob-community-docs`，所有相对路径均以该目录为根。
2. 开始修改前先阅读目标文件，不得根据本文档臆造现有代码；保持项目现有 Vue、TypeScript、CSS 和测试风格。
3. 直接实施全部 Task，不要停留在分析、计划、伪代码或只修改一两个文件的状态。
4. 每完成一个 Task，运行该 Task 指定的测试；失败后先修复，不得带着红色测试进入下一个 Task。
5. 不新增任何 npm 依赖，不引入 UI 框架、动画库、Sass、Less、UnoCSS 或 Tailwind。
6. 不修改 `.content/`，它是构建时重建的生成目录。
7. 不修改文档正文仓库，不逐页给 Markdown 添加样式类。
8. 不修改以下两个参考仓库，它们只用于理解设计语言：
   - `/Users/neohuang/Desktop/WorkCommonUse/UIKIT/easemob-uikit-vue`
   - `/Users/neohuang/Desktop/WorkCommonUse/Demo/easemob-demo-vue3`
9. 保留现有路由、搜索、产品切换、Demo、Mermaid、百度统计、编辑链接和暗色切换功能。
10. 不执行 `git commit`、`git push`、`git reset`、`git rebase` 或其他 Git 写操作。
11. 不使用全局 `* { transition: none !important; }` 之类粗暴降级；每类动效单独处理 reduced-motion。
12. 最终必须运行 `pnpm test` 和 `pnpm build`。未运行、未通过或未完成浏览器验收时，不得声称任务全部完成。

---

## 1. 项目背景与现状

这是一个基于 VitePress 1.6 + Vue 3 的环信 UIKit 聚合文档站。仓库只维护站壳、共享主题、内容同步和公开边界检查，正文由其他源码仓库同步到 `.content/`。

常用命令：

```bash
pnpm dev       # 同步内容并启动开发服务器
pnpm test      # Node test runner，运行 tests/*.test.mjs
pnpm build     # 内容同步、边界检查、VitePress 构建、产物检查
pnpm preview   # 预览构建产物
```

现有主题关键文件：

- `.vitepress/theme/style.css`：全局主题样式，当前约 589 行。
- `.vitepress/theme/Layout.vue`：自定义布局，已有暗色圆形扩散 View Transition。
- `.vitepress/theme/index.ts`：主题入口，已有百度统计的 `router.onAfterRouteChanged`。
- `.vitepress/config.ts`：站点配置，已有 `markdown.config` 和 GitHub Alert 标题本地化。
- `.vitepress/theme/components/UiKitDocsSwitcher.vue`：产品切换下拉，已有短淡入动画。
- `.vitepress/components/ChangelogTabs.vue`：更新日志 Tab。
- `.vitepress/components/DocsConfigPanel.vue`：交互式配置面板。
- `.vitepress/theme/DemoBlock.vue`：Demo 容器。
- `.vitepress/components/IconGallery.vue`：图标画廊。

现状判断：

- 已有品牌蓝、46rem 正文阅读宽度、系统中文字体栈和基础圆角，必须保留，不重做设计。
- 侧栏仍接近 VitePress 默认风格，分组层级、hover、选中态和折叠反馈需要重点提升。
- 表格目前主要依赖 `.vp-doc table { display: block; overflow-x: auto; }` 做溢出兜底，视觉和窄屏键盘可用性不足。
- 圆角存在 4/6/8/10/12px 等分散值，动效存在 140/150/160/200/250ms 等分散值，需要 token 化。
- 全站约 142 个 Markdown 文件含表格，因此表格必须集中治理。

---

## 2. 目标、非目标与验收底线

### 2.1 目标

- 建立统一的颜色衔接、间距、圆角、阴影和动效 token。
- 让侧栏具有清晰分组、轻量 hover、明确 active、合理缩进和移动端热区。
- 提升 Markdown 表格、正文、代码块、提示块和 Demo 容器的阅读体验。
- 只添加必要的页面、折叠、下拉和 Tab 动效。
- 浅色、暗色、窄屏、键盘操作和 reduced-motion 均可用。

### 2.2 非目标

- 不调整信息架构、侧边栏数据、路由或文档内容。
- 不照搬 IM 的消息气泡、重卡片、重阴影、玻璃拟态或弹性动画。
- 不把移动端表格强行转换为卡片列表。
- 不为追求视觉效果牺牲正文宽度、对比度、滚动性能或构建稳定性。

### 2.3 验收底线

- 普通文字对比度至少 4.5:1；大文字和关键非文本状态至少 3:1。
- 移动端可交互热区至少 44×44px。
- 375/390px 视口下不得出现整页横向滚动；宽表格只能在自身容器内滚动。
- 所有新增动效优先使用 `opacity` 和 `transform`，并支持 `prefers-reduced-motion: reduce`。
- 键盘焦点清晰可见，不能仅通过颜色表达选中状态，active 还必须有 600 字重。

---

## 3. 已确定的设计规范

### 3.1 Token 名称和值

在 `.vitepress/theme/styles/tokens.css` 中定义以下 token，并同步提供 `:root` 与 `.dark` 所需的颜色覆盖：

| 类别 | Token | 值/用途 |
| --- | --- | --- |
| 间距 | `--doc-space-1` ～ `--doc-space-7` | `4px / 8px / 12px / 16px / 24px / 32px / 48px` |
| 圆角 | `--doc-radius-sm` | `6px`，小按钮、小控件 |
| 圆角 | `--doc-radius-md` | `8px`，侧栏项、输入控件 |
| 圆角 | `--doc-radius-lg` | `12px`，表格、代码块、Demo |
| 圆角 | `--doc-radius-xl` | `16px`，仅大型浮层 |
| 圆角 | `--doc-radius-pill` | `999px`，徽章和胶囊 |
| 动效 | `--doc-motion-fast` | `140ms` |
| 动效 | `--doc-motion-base` | `180ms` |
| 动效 | `--doc-motion-slow` | `240ms` |
| 缓动 | `--doc-motion-ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| 缓动 | `--doc-motion-ease-decel` | `cubic-bezier(0, 0, 0.2, 1)` |
| 缓动 | `--doc-motion-ease-accel` | `cubic-bezier(0.4, 0, 1, 1)` |
| 阴影 | `--doc-shadow-sm` | 轻量控件/Tab 阴影 |
| 阴影 | `--doc-shadow-lg` | 下拉和大型浮层阴影 |
| 导航 | `--doc-nav-hover-bg` | 浅色用中性软底，暗色独立覆盖 |
| 导航 | `--doc-nav-active-bg` | 由品牌色派生的软底，暗色独立覆盖 |

颜色优先消费已有 `--vp-c-brand-*`、`--vp-c-text-*`、`--vp-c-bg*`、`--vp-c-divider`，不要重复创建一整套无意义的颜色别名。

品牌蓝 `hsl(203, 100%, 60%)` 可用于图形填充，但不要直接用于所有小字号正文链接；正文和 active 文字必须保持对比度。

### 3.2 侧栏规格

- 一级分组：清晰标题、稳定垂直节奏，减少生硬分隔。
- 子级：以缩进表达层级，弱化或移除默认纵向边线。
- 链接：`--doc-radius-md`；hover 用 `--doc-nav-hover-bg`。
- active：品牌软底 + 品牌文字 + 600 字重。
- `:focus-visible`：2px 品牌色 outline，offset 2～3px。
- caret：只做 140～180ms 旋转，不做回弹。
- 桌面保持紧凑；移动端链接和 caret 热区至少 44px。

### 3.3 表格与正文规格

- 表格外容器：12px 圆角、1px divider 边框、自身横向滚动、清晰 focus-visible。
- 表格保持原生 `<table>`、`<thead>`、`<tbody>`、`<th>`、`<td>`。
- 表格恢复 `display: table; width: 100%`，使用 `border-collapse: separate; border-spacing: 0`。
- 表头使用 `--vp-c-bg-soft`，13px 左右、600 字重。
- 单元格留白以 `12px 16px` 为基准，垂直顶端对齐。
- 行分隔使用细线，hover 仅使用轻量底色。
- 长类型、长默认值和长代码允许断行；取消当前对整个首列强制 `white-space: nowrap` 的规则。
- 保留 46rem 正文宽度、中文字体栈和标题字体选择，只校准间距、列表、引用、行内代码、图片、代码块、提示块和 Demo 容器。

### 3.4 动效规格

- 路由切换：约 180ms 淡入 + 4px 垂直位移，旧页面轻微淡出。
- 侧栏折叠：caret 旋转 + 子项轻微透明度/位移；不测量高度，不动画 `height/width/padding`。
- 产品下拉：保留当前短淡入和轻微缩放，只统一 token。
- Changelog Tab：只给新显示面板做短淡入，不做滑动和交错。
- 首次加载、同页 hash 跳转、不支持 View Transitions、reduced-motion 时直接显示最终状态。
- 暗色扩散现有 320ms 可保留，路由和暗色动画必须通过状态隔离，不能互相覆盖。

---

## 4. 文件变更地图

允许创建：

- `.vitepress/theme/styles/tokens.css`：全站基础 token。
- `.vitepress/theme/styles/navigation.css`：顶部导航、侧栏、右侧大纲。
- `.vitepress/theme/styles/content.css`：Markdown、表格、代码块、提示块、Demo 内容样式。
- `.vitepress/theme/styles/motion.css`：路由及共享动效。
- `.vitepress/support/table-wrapper.mjs`：Markdown-it 表格包装插件。
- `tests/docs-visual-theme.test.mjs`：token、导航和动效契约测试。
- `tests/docs-table-wrapper.test.mjs`：表格 renderer 测试。

允许修改：

- `.vitepress/theme/style.css`
- `.vitepress/theme/index.ts`
- `.vitepress/theme/Layout.vue`
- `.vitepress/config.ts`
- `.vitepress/theme/components/UiKitDocsSwitcher.vue`
- `.vitepress/components/ChangelogTabs.vue`
- `.vitepress/components/DocsConfigPanel.vue`
- `.vitepress/theme/DemoBlock.vue`
- `.vitepress/components/IconGallery.vue`
- `tests/product-dropdown.test.mjs`（仅在既有断言需要同步且行为确实未退化时）

除上述文件及本计划文档外，不主动修改其他文件。

---

## Task 1：建立 Token 基础并完成侧栏整改（P0）

**目标：** 先获得最明显的视觉提升，并为后续表格、组件和动效提供统一变量。

- [x] **1.1 阅读并记录基线**
  阅读 `style.css`、`UiKitDocsSwitcher.vue` 和 VitePress 默认 `VPSidebarItem.vue` 的真实 DOM/CSS。启动 `pnpm dev`，记录首页、Vue 快速开始和宽侧栏页面在 1440px、390px，浅色、暗色下的基线截图。

- [x] **1.2 先写失败测试**
  创建 `tests/docs-visual-theme.test.mjs`，使用 Node 内置 `node:test`、`node:assert/strict`、`node:fs`：
  - 断言 tokens/navigation 文件存在。
  - 断言第 3.1 节所有 token 名称和关键值存在。
  - 断言 `.dark` 覆盖存在。
  - 断言侧栏 hover、active、focus-visible、移动端 44px 和 reduced-motion 规则存在。

- [x] **1.3 确认测试按预期失败**

  ```bash
  node --test tests/docs-visual-theme.test.mjs
  ```

  预期：因新文件或规则不存在而 FAIL。

- [x] **1.4 实现 token 和导航样式**
  创建 `tokens.css`、`navigation.css`，在 `style.css` 顶部通过相对路径引入，并迁移原有品牌/导航规则，不能保留两份互相覆盖的旧规则。
  - 按第 3.1、3.2 节完成侧栏。
  - 使用 VitePress 真实的 `.VPSidebarItem.level-N`、`.item`、`.link`、`.text`、`.items`、`.caret`、`.collapsed`、`.is-active` 类。
  - 产品下拉切换到相同间距、圆角、阴影和 motion token。
  - 保留现有 DOM、ARIA、产品切换逻辑和移动菜单行为。

- [x] **1.5 验证 Task 1**

  ```bash
  node --test tests/docs-visual-theme.test.mjs
  pnpm test
  ```

  预期：全部 PASS。

  浏览器验收：分组层级、active 胶囊、hover、键盘焦点、折叠 caret、390px 移动菜单均正常，整页无横向滚动。

## Task 2：统一 Markdown 表格与正文排版（P0）

**目标：** 通过一次集中修改覆盖所有 Markdown 表格，同时保证原生语义、长内容和窄屏可用性。

- [x] **2.1 先写失败测试**
  创建 `tests/docs-table-wrapper.test.mjs`：
  - 直接导入 `.vitepress/support/table-wrapper.mjs` 的 `withAccessibleTables`。
  - 使用 VitePress 暴露的 Markdown renderer 创建测试 renderer 并注册插件。
  - 渲染含表头、行内代码和两行数据的 Markdown 表格。
  - 断言只产生一个 `.doc-table-wrapper`。
  - 断言 wrapper 具有 `tabindex="0"`、`role="region"`、`aria-label="数据表格，可横向滚动"`。
  - 断言原生 `table/thead/tbody` 保留，单元格文本和行内代码未被改写。

- [x] **2.2 确认测试按预期失败**

  ```bash
  node --test tests/docs-table-wrapper.test.mjs
  ```

  预期：因 `withAccessibleTables` 不存在而 FAIL。

- [x] **2.3 实现 `withAccessibleTables(md)`**
  在 `.vitepress/support/table-wrapper.mjs` 导出该函数：
  - 扩展 `md.renderer.rules.table_open` 和 `table_close`。
  - 保留默认 renderer 行为，不自行转义或重建单元格。
  - `table_open` 在默认 `<table>` 前追加上述 wrapper 开始标签。
  - `table_close` 在默认 `</table>` 后追加 `</div>`。
  - 在 `.vitepress/config.ts` 现有 `markdown.config` 中注册一次，不影响 GitHub Alert 规则。

- [x] **2.4 实现内容样式**
  创建 `content.css` 并由 `style.css` 引入，迁移现有正文、表格、代码块和提示块规则：
  - 滚动、边框和外圆角放在 `.doc-table-wrapper`，不再让 `table` 自身承担 block 滚动容器。
  - 用足够明确的作用域选择器覆盖 VitePress 默认表格样式，但不使用 `!important`。
  - 按第 3.3 节完成表头、单元格、断词、行 hover、wrapper focus-visible。
  - 保留 `.vp-doc` 现有可读性规则，避免影响 Demo 内部 UIKit 组件。

- [x] **2.5 验证 Task 2**

  ```bash
  node --test tests/docs-table-wrapper.test.mjs
  pnpm test
  ```

  预期：全部 PASS。

  至少检查以下页面：
  - `/components/chat-container`
  - `/uniapp/guide/api-kit`
  - `/solutions/customer-service/api-database`

  验收：宽表不撑破正文；长代码可读；375px 仅表格容器横向滚动；键盘聚焦滚动区域后可用方向键滚动；暗色表头、边框和文字对比正常。

## Task 3：补齐必要切换动效与降级（P1）

**目标：** 增强切换反馈，不打断导航，不与暗色扩散冲突，不让 reduced-motion 用户看到位移或淡入。

- [x] **3.1 扩展失败测试**
  在 `docs-visual-theme.test.mjs` 添加：
  - `motion.css` 存在且消费统一 motion token。
  - 路由代码存在 View Transition 特性检测、同页 hash 旁路、reduced-motion 旁路和 SSR 防护。
  - 原有百度统计 `_hmt.push(['_trackPageview', to])` 保留。
  - 路由、侧栏、下拉和 Tab 都有 reduced-motion 降级。
  - 除既有暗色 `clip-path` 外，不新增 `height/width/padding` 布局动画。

- [x] **3.2 确认新增测试按预期失败**

  ```bash
  node --test tests/docs-visual-theme.test.mjs
  ```

- [x] **3.3 实现路由 View Transition**
  在 `.vitepress/theme/index.ts` 的现有 router 配置中实现，保留 `onAfterRouteChanged` 统计逻辑：
  - 仅在浏览器环境、`document.startViewTransition` 存在、用户未要求 reduced-motion、目标不是同页 hash 时启用。
  - 过渡开始前设置 `document.documentElement.dataset.docRouteTransition = 'true'`。
  - 不要在旧 DOM 尚未替换时就完成新快照：`onBeforeRouteChange` 启动 transition 后允许路由继续，transition 回调必须等待实际 `onAfterRouteChanged` 和 `nextTick()` 后再完成。
  - 可通过保存一个一次性 resolver，让 `onAfterRouteChanged` 先执行原百度统计，再通知等待中的 transition。
  - `transition.finished` 后清理 data 属性和临时 resolver；快速连续导航不得排队播放动画，也不能遗留 pending Promise。
  - 不支持或跳过动画时必须沿现有直接导航路径执行。

- [x] **3.4 实现共享与局部动效**
  创建 `motion.css` 并由 `style.css` 引入：
  - 路由动画选择器必须限定在 `html[data-doc-route-transition]` 状态。
  - 当前 `style.css` 对 `::view-transition-old(root)` 和 `::view-transition-new(root)` 的全局 `animation: none` 是暗色扩散所需，不能无意破坏；必要时将暗色规则与路由规则分别限定状态。
  - 侧栏、产品下拉、Changelog Tabs 全部消费 `--doc-motion-*`。
  - 侧栏不支持的离散显示过渡环境直接切换，不通过 JS 测量内容高度。
  - `Layout.vue` 保留现有暗色 toggle 契约和 reduced-motion 直接切换。

- [x] **3.5 验证 Task 3**

  ```bash
  node --test tests/docs-visual-theme.test.mjs
  pnpm test
  ```

  预期：全部 PASS。

  浏览器逐项验收：连续快速切换文档、同页 hash、浏览器前进/后退、暗色切换、产品切换、侧栏折叠、Changelog Tab。模拟 `prefers-reduced-motion: reduce` 后全部直接呈现，无位移、缩放或淡入，导航不中断。

## Task 4：组件收尾与全站验收（P1）

**目标：** 消除剩余视觉漂移，并证明现有功能、内容边界和生产构建没有回归。

- [x] **4.1 清理组件视觉漂移**
  检查并修改：
  - `.vitepress/components/DocsConfigPanel.vue`
  - `.vitepress/components/ChangelogTabs.vue`
  - `.vitepress/theme/DemoBlock.vue`
  - `.vitepress/components/IconGallery.vue`
  - `.vitepress/theme/style.css` 中剩余 Demo、徽章、占位和卡片样式

  将分散的 6/8/10/12px 圆角、140/150/160/200ms 时长和硬编码阴影替换为 Task 1 token。圆形头像、问号圆点、胶囊徽章等语义特例可以保留。不得改变组件 props、事件、DOM 语义和 Demo 行为。

- [x] **4.2 全量自动化测试**

  ```bash
  pnpm test
  ```

  预期：所有测试 PASS，包括内容同步、路径安全、sidebar、面包屑和产品下拉移动样式。

- [x] **4.3 完整生产构建**

  ```bash
  pnpm build
  ```

  预期：内容同步、公开边界检查、VitePress 构建和产物检查全部通过，无 Vue、TypeScript、CSS 或死链错误。

- [x] **4.4 浏览器验收矩阵**
  在 1440、1280、768、390/375px 下检查浅色和暗色；另以 reduced-motion 重跑关键交互。

  页面至少包括：
  - 首页
  - Vue 快速开始
  - 组件宽表页
  - 更新日志
  - uniApp API 页
  - 解决方案页

  功能至少包括：搜索、产品切换、侧栏折叠、Demo 展开、代码复制、上一篇/下一篇、暗色切换和 hash 定位。

- [x] **4.5 最终交付报告**
  最终回复必须包含：
  - 实际修改和新建的文件。
  - 每个 Task 的完成状态。
  - `pnpm test` 和 `pnpm build` 的真实结果。
  - 实际检查过的页面、视口、明暗和 reduced-motion 结果。
  - 前后截图或截图路径。
  - 未解决项和未能验证项；没有则明确写“无”。

---

## 5. 完成定义（Definition of Done）

只有同时满足以下条件，才可以宣布整改完成：

- [x] Task 1～4 的代码和样式全部实施，不只是新增 token 文件。
- [x] 侧栏、表格、正文、路由动效和自定义组件均有可见且一致的改进。
- [x] 所有新增测试及既有测试通过。
- [x] `pnpm build` 完整通过。
- [x] 暗色、移动端、键盘和 reduced-motion 已实际验证。
- [x] 未引入依赖，未修改生成内容和参考仓库，未改变现有功能契约。
- [x] 最终报告只陈述真实执行和真实验证结果。
