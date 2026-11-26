---
name: community-docs-design
description: Use when creating, modifying, reviewing, or planning UI, VitePress themes, homepages, navigation, CSS, Vue components, animations, responsive layouts, accessibility, or visual tests in the Easemob community documentation repository.
type: prompt
whenToUse: When a task affects the visual design, interaction, navigation, code presentation, motion, responsive behavior, or design review of the community documentation site.
---

# 环信社区文档设计规范

## 核心原则

**当前实现是设计基准，Nuxt 是表达能力参考，不是可替换的模板。** 借鉴其信息层级、导航秩序、代码呈现和交互完成度，保留环信品牌、现有内容叙事与自定义 VitePress 架构。彻底改造意味着把体验做完整，不意味着推倒重来。

## 先读取现行基准

| 范围 | 必须核对的实现 |
|---|---|
| 品牌与 token | `.vitepress/theme/styles/tokens.css` |
| 首页结构与内容 | `.vitepress/theme/components/home/`、根目录 `index.md` |
| 首页布局与响应式 | `.vitepress/theme/styles/home.css` |
| 全站与文档导航 | `.vitepress/theme/components/navigation/`、`.vitepress/theme/docs-navigation.ts` |
| 动效与降级 | `CommunityHome.vue`、`HomeCodeShowcase.vue`、`tests/home-motion.test.mjs` |
| 依赖与命令 | `package.json`，同时检查 lockfile |

不要凭框架默认样式、通用审美或记忆中的断点替代这些文件中的现行约定。

## 视觉系统

- 颜色优先消费 `--vp-c-*`、`--doc-*`、`--home-*`。品牌主色是环信蓝，标题使用 Smiley Sans，正文使用系统中文字体栈。
- 新增共享颜色、间距、圆角、阴影或时长时，先扩展 `tokens.css`；组件局部语义变量可留在组件或 `home.css`，不得另起一套硬编码色板。
- 首页内容宽度基准为 `1200px`，文档布局为 `1280px`；两者不是同一个变量，不得为追求“更大气”擅自互相覆盖。
- 保持浅色与暗色主题的表面层级、边框和文字对比度。品牌填充蓝不直接作为浅色背景的小字号文字色，链接和 active 文本使用 `--doc-link-text` / `--doc-nav-active-text`。
- 使用既有 `AppIcon`、间距、圆角和按钮语言。不要引入 Nuxt 绿、通用 Element UI 卡片、随机渐变或另一套图标库来制造“新意”。

## 首页与代码呈现

- 保留 `CommunityHome` 的内容叙事和真实 CTA。`HomeHero` 的安装命令、代码工作台，`HomeEcosystem` 的生态入口，以及解决方案与社区区块都是现有产品表达，不因视觉改版默认删除、迁移或重复。
- 代码工作台采用“场景 tabs + 文件树 + 文件路径 + 真实源码 + 复制操作”的完整结构。新增代码展示优先复用 `HomeCodeShowcase` 和 `home-code-examples.ts`，不退化成单一静态 `<pre>`。
- 示例代码必须可核实，包名、路径和链接不得臆造；不得展示未经验证的 Star、下载量或维护状态。
- tabs 使用真实 `tablist` / `tab` / `tabpanel` 语义，支持方向键、Home/End、可见焦点和单一活动面板。
- 平台切换只认 `.vitepress/support/platforms.mjs` 的 key：偏好全局记忆、地址可分享（`?platform=`），非活动面板用 `hidden` + `inert` 保留挂载，目录只反映可见平台；代码组使用 `::: code-group`，每块必须带 `[标题]`。
- 长命令与源码只在局部滚动容器内横向滚动，不能造成页面级横向溢出。移动端可重排为单列，但不得删掉复制、文件切换或键盘能力。

## 导航与文档布局

- 保留 `SiteHeader`、`DocsLayout`、`DocsSidebar`、`DocsToc` 等自定义壳，不切回 VitePress 默认导航，也不通过引入 Nuxt UI/Tailwind 重写。修改导航前同时读取 `docs-context.ts`、`docs-navigation.ts`、`UiKitDocsSwitcher.vue` 和对应 `tests/docs-*.test.mjs`、`product-dropdown.test.mjs`。
- 全站头部、产品分类、产品切换、搜索、仓库入口、编辑链接和移动抽屉是同一套导航能力；改版不得只美化桌面而丢失移动端或文档上下文。
- 产品切换属于 `SiteHeaderNav` 主导航序列，通过首个导航项后的 `after-leading` 插槽放在“首页”之后，形成“首页 → 当前产品 → 指南 / 组件 / 解决方案”。社区首页和文档页都保留该入口，不再挂到品牌区，也不为首页单独隐藏。
- 产品选项只从 `productOptions` 读取，使用真实链接、图标、说明和 `aria-current`；它是链接 disclosure，不添加 `role="menu"`。桌面触发项采用与其他主导航一致的无边框样式，支持 hover/click；移动端在同一菜单内联展开，窄屏面板允许收缩，不能保留导致横向溢出的固定最小宽度。
- 文档桌面端保持“当前分类页面树 / 正文 / circuit 目录”三列结构；移动端 Menu 与目录抽屉互斥。共享抽屉状态必须保证嵌套或跨断点场景下滚动锁定、Esc 关闭、焦点返回和路由关闭仍有效。
- 头部尺寸使用 `--docs-header-height: 64px`、`--docs-category-height: 48px` 及 `--docs-header-total`，避免硬编码第二套偏移。
- 首页响应式基准为 `1120px / 900px / 640px`；导航以 `1023px` 作为桌面/抽屉分界，辅以 `1279px` 标题精简和 `639px` 间距收紧，内容与工具热区另核对 `767px` 规则。不同层级不得互套断点；修改前先读实际媒体查询，并保持 Layout、SiteHeader、SectionNav、Sidebar 与 Drawer 一致。
- 交互热区至少 `44px`。文档路由直接切换，不恢复整页 View Transition 交叉叠化。产品切换验收必须实际跳转不同产品路由并核对当前项，同时覆盖桌面、320–390px 移动菜单、浅暗主题与横向溢出。

## 动效规范

- 简单颜色、透明度和菜单反馈使用 CSS；需要手势、弹簧或等待退出后再进入的局部场景使用现有 `motion-v`。不要为同类效果再引入 GSAP、Lenis、轮播或 3D 库。
- 动效只服务层级和状态变化，优先 `opacity` / `transform`，不做滚动劫持、自动轮播、鼠标跟随或持续大面积动画。
- **一个元素只能有一个 transform 控制者。** 滚动 reveal 与 Motion hover/press 必须拆到父子元素；CSS 不再对 Motion 元素添加 transform transition 或 hover transform。
- `AnimatePresence mode="wait"` 用于互斥面板，快速切换后仍只能有一个面板。
- `MotionConfig reduced-motion="user"` 与 `useReducedMotion()` 按现有门户边界使用，不无理由扩散为全站行为。
- reduced-motion 下把位移和缩放目标本身设为 `y: 0`、`scale: 1`，并保留针对性 CSS 保护清除内联 transform；不能只缩短时长或跳到偏移终点。透明度可保留，功能必须立即可用。

## 实施约束

1. 先说明保留哪些现行结构、复用哪些 token/组件，再提出新增部分。
2. 延续现有 Vue SFC、`node:test`、TypeScript 和 CSS 分层习惯；先写能复现问题的测试，再修改实现。
3. 新依赖必须有明确、现有库无法简洁完成的价值。VitePress 支持完整 Vue 自定义主题，不得以“框架限制”为由迁移站点。
4. 用户明确要求改变信息架构时可以调整，但必须列出受影响的叙事、路由、测试和移动行为，不能把“彻底”当作默认推翻设计的理由。
5. 计划或审查结论必须覆盖：token、首页/导航结构、代码展示、动效降级、响应式和生产验收，不用“整体保持一致”代替检查。

## 验收合同

- 自动化：运行 `pnpm test` 与 `pnpm build`，新增交互必须有对应回归测试且无 Vue stub 警告。
- 生产验证：重新构建后**重启 preview**，避免旧进程继续提供旧 hash 资源；不要在内容同步期间保留 preview。
- 真实浏览器检查桌面和 390px 移动布局、明暗主题、键盘、复制、tabs、抽屉与快速连续操作。
- reduced-motion 在页面加载前启用，读取计算样式确认面板、按钮和卡片为 `transform: none`，而非只看源码。
- 首页 bento 保持预期行列，文档页无头部遮挡、正文/侧栏/大纲错位或整页横向滚动。

## 常见回退与纠正

| 旧路 | 现行做法 |
|---|---|
| 默认 VitePress/Element UI 皮肤 | 使用现有自定义壳和环信 token |
| 复制 Nuxt 品牌与组件库 | 只借鉴其信息层级和代码呈现 |
| 为显得彻底而重排全部首页 | 保留有效叙事，针对缺口完整改造 |
| 新增独立硬编码色板与断点 | 扩展 token，服从现行响应式体系 |
| 静态代码块或只有视觉的 tabs | 完整、可访问、可复制的代码工作台 |
| CSS 与 Motion 同抢 transform | 父子拆分所有权 |
| 只做源码检查或开发页目测 | 全量测试、构建、重启 preview 后实测 |
