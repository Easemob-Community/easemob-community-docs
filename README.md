# 环信开发者社区文档站

收录环信解决方案、社区代码生态插件、Vue UIKit 与 uni-app 技术文档的社区文档门户。仓库只维护 VitePress 站壳、共享主题、内容同步和公开边界检查；各 UIKit 的文档正文、示例、API 生成结果与更新日志仍由对应源码仓库维护。

## 仓库关系

```text
easemob-community-docs       # VitePress 站壳与门户构建
easemob-uikit-vue            # Vue 文档：apps/docs/docs.manifest.mjs
easemob-uikit-uniapp         # uniApp 文档：docs/docs.manifest.mjs
easemob-uikit-callkit        # 音视频 CallKit 文档：docs/docs.manifest.mjs
easemob-customer-service     # 解决方案文档：easemob-customer-docs/（清单由本仓库 solutions.manifest.mjs 持有）
```

- 社区门户首页由本仓库根目录 `index.md` 持有，通过 `portal.manifest.mjs` 同步到根路径。
- Vue 产品首页位于 `/vue/`，指南和组件继续使用现有根路径，组件 demo 直接编译 Vue 源码。
- uniApp 文档位于 `/uniapp/`，只同步 manifest 显式声明的公开内容。
- 音视频 CallKit 文档位于 `/callkit/`，聚合 Vue 3 Web、uni-app x 与传统 uni-app 三端接入文档，只同步 manifest 显式声明的公开内容。
- 解决方案总览位于 `/solutions/`。智能客服 `/solutions/customer-service/` 的正文来自 `easemob-customer-service` 仓库；商家多角色会话 `/solutions/merchant-multi-role/` 等独立方案可直接保存在本仓库 `solutions/` 下。
- 所有解决方案页面均由本仓库根目录 `solutions.manifest.mjs` 显式声明；本地页面在 entry 上设置 `local: true`，并可用 `editUrlBase` 指定自己的编辑地址。
- uniApp 的 `.uvue` / UTS 不由 VitePress 编译。后续交互 demo 应由 uniApp 仓库独立构建 H5，再以静态产物或外链接入。
- `PLAN.md`、`STATUS.md`、SPIKE、REVIEW、RELEASE、EVAL 等内部材料禁止进入 uniApp 公开内容。

## 环境要求

- Node.js 18+
- pnpm 9.12.3+
- 首次构建前，先在 Vue 源码仓库完成 `pnpm install`（API 生成器与 demo 源码依赖使用该仓库的 `node_modules`）。
- 默认三个仓库克隆在同一父目录。也可通过环境变量指定位置：

```bash
export VUE_UIKIT_ROOT=/path/to/easemob-uikit-vue
export UNIAPP_UIKIT_ROOT=/path/to/easemob-uikit-uniapp
export CALLKIT_UIKIT_ROOT=/path/to/easemob-uikit-callkit
export CUSTOMER_SERVICE_ROOT=/path/to/easemob-customer-service
```

## 安装与开发

```bash
pnpm install
pnpm dev
```

`pnpm dev` 先生成 Vue API / changelog，再同步到 `.content/` 并启动 VitePress。修改源仓库文档后重新运行 `pnpm dev`；不要在同步或构建期间保留 preview 进程，因为同步会重建 `.content/`。dev 运行期间要验证构建产物，用 `npx vitepress build .content`（只构建、不重跑 `content:sync`），否则 `pnpm build` 会删掉 `.content`，正在运行的 dev server 会失去站点配置、退回 VitePress 默认主题。

```bash
pnpm test       # 内容同步、路径安全与公开边界测试
pnpm build      # 同步、公开边界检查、完整站点构建、产物边界复查
pnpm test:demos # 用 Chromium 检查已经生成的本地站点产物
pnpm preview    # 预览 .content/.vitepress/dist
```

构建产物：`.content/.vitepress/dist`。当前站点保持 `cleanUrls: false`，部署时需保留 `.html` 对象访问方式。

目录索引：直接访问 `/solutions/`、`/vue/` 等目录 URL 依赖托管层把 `/path/` 解析为 `/path/index.html`。OSS 无目录索引能力，若 CDN 对 404 兜底回源到根 `index.html`，目录 URL 会拿到首页 SSR HTML，hydration 错乱导致正文空白。主题层（`.vitepress/theme/index.ts`）已内置检测兜底：发现 SSR 页面与 location 不一致时重定向到显式 `.html` 地址（由 `.vitepress/support/page-key.mjs` 提供判据）。根治需在 CDN 配置目录索引重写规则（`^/(.*)/$` → `/$1/index.html`，优先级高于 404 兜底），或为 bucket 开启静态网站托管并让 CDN 回源到 website endpoint。

站点会每分钟 GET 请求入口 HTML，通过 `ETag`（优先）或 `Last-Modified` 指纹检测新构建；首次请求只建立基线，指纹变化后停止轮询并提示刷新。页面隐藏时暂停检测，回到前台立即检查；`localhost` 与 `127.0.0.1` 不发起检测。部署时需确保入口 HTML 不被长期缓存，且服务器或 CDN 会返回随发布变化的 `ETag` 或 `Last-Modified`，否则无法提示更新。

## 内容 manifest

每个源码仓库通过 manifest 声明。解决方案例外：`solutions.manifest.mjs` 由本仓库持有，可同时登记 `CUSTOMER_SERVICE_ROOT` 远程内容和门户本地内容：

- `entries`：源文件 / 目录到 `.content/` 的映射；解决方案本地页面设置 `local: true`，其 `from` 相对门户根目录解析；
- `versionFiles`：产品版本来源；
- `locale`：该产品独立的 nav、sidebar 和 editLink；
- `markdownReplacements`（可选）：聚合路径变化后的 Markdown 链接重写；
- `prependMarkdown`（可选）：同步时为每个 Markdown 页面注入的前缀（如逐页关闭 editLink 的 frontmatter）。

新增公开页面时，同时登记 `entries` 和 sidebar；解决方案本地页面还应设置对应仓库的 `editUrlBase`。uniApp 不允许直接同步整个 `docs/` 目录。

VitePress 会序列化 `editLink.pattern` 函数，因此函数必须自包含，不能引用 manifest 外部变量。

## 更新日志的文档跳转

更新日志正文仍由 `easemob-uikit-vue` 的 `apps/docs/scripts/split-changelog.mjs` 从根 `CHANGELOG.md` 生成；「关键新增功能」到文档位置的映射由本仓库 `scripts/changelog-doc-links.mjs` 持有，同步 `.content/` 时把命中的加粗小标题改写成 `**[标题](/路径#锚点)**`，让更新日志页上的高亮本身可点击：

- 新增跳转：在 `CHANGELOG_DOC_LINKS` 对应包下加 `{ title, to }`。`title` 与 `CHANGELOG.md` 中 `- **标题**：` 的标题逐字一致；`to` 使用站内路径（不带 `.html`）并以 `#锚点` 结尾。
- 锚点按 VitePress 的标题 slug 规则生成（中文保留，空格与 ASCII 标点折叠为 `-`）；`<!-- @include: ... -->` 引入片段里的标题同样计入。
- `pnpm content:check` 与 `pnpm build` 会校验标题、目标页面和锚点，映射或文档标题改动导致失效时直接失败，避免线上死链。
- 只改站点同步产物，根 `CHANGELOG.md` 与 npm 包保持纯文本。
- 跨页带 `#锚点` 跳转后，目标标题会短暂闪烁一次提示落点（`.vitepress/support/hash-highlight.mjs`）；同页目录点击不触发，`prefers-reduced-motion` 下改为静态高亮。

## 平台与代码组书写约定

平台切换由站壳组件 `<UniAppPlatformTabs>` 提供，平台 key 以 `.vitepress/support/platforms.mjs` 为准（当前为 `android`、`harmony`）。每个平台一个具名插槽，至少两个；平台块必须位于页面顶层，不能嵌套在列表、引用或另一个平台块里：

````md
<UniAppPlatformTabs>
<template #android>
...Android 专属内容...
</template>
<template #harmony>
...HarmonyOS 专属内容...
</template>
</UniAppPlatformTabs>
````

- `platforms="android,harmony"` 可省略；显式声明时必须与 slot 一一对应，未知、重复或缺失的平台会让构建失败。
- 选择会写入地址 `?platform=<key>` 并记忆；非活动面板保留在 DOM（`hidden` + `inert`），目录只显示当前平台可见的标题。
- 代码组使用 VitePress 原生 `::: code-group`，组内每个代码块都必须带 `[标题]`：

````md
::: code-group

```bash [npm]
npm install
```

```bash [pnpm]
pnpm add
```

:::
````

平台与代码组规则由 `scripts/platform-authoring.mjs` 校验，`pnpm content:check` 与 `pnpm build` 都会执行；错误信息统一为 `file:line message`。

## 搜索与目录

站内搜索是 VitePress 本地搜索（MiniSearch）。默认分词只按空格和标点切分，一整句中文会成为一个超长 token，导致“网络重连”“发送失败”这类词搜不到；`.vitepress/support/search-tokenizer.mjs` 因此把 CJK 连续片段切成相邻二字组合（单字片段保留单字），英文/数字仍按原规则切分并转小写。该函数会被 `serializeFunctions` 序列化进浏览器，函数体必须自包含（不能引用模块作用域常量）；索引侧和查询侧共用同一个函数，改完后要重新构建才会生成新索引。

配置项的可发现性依赖标题层级：`outline.level` 是 `[2, 4]`，生成式 API 里每个配置项的 `#### config.*` 会出现在“本页目录”里。新写的配置说明如果只放在表格行里（没有 H4），目录里就没有入口，只能靠搜索命中整个小节；行数多的大表格建议像 `components/message-list` 那样给每个配置项一个 H4 小节。

已知边界：搜索索引只覆盖 Markdown 页面。`/community/*` 详情页的正文由 `<CommunityDetail>` 在客户端渲染（页面源文件只有 frontmatter 和组件标签），所以社区文章、视频、项目的正文不在索引里，目前只能从社区门户进入。

## 发布

目前采用手动构建、手动上传产物的方式。发布使用 `pnpm build:release`，其中浏览器检查未通过时命令会以非零状态退出。首次使用时先安装 Chromium。

```bash
pnpm exec playwright install chromium --only-shell
pnpm build:release
```

浏览器检查从同步后的公开 Markdown 识别 `<demo>`，在本地访问生产产物，核对预览是否有内容，并实际操作消息发送状态和群已读。检查失败会输出页面和可用的错误信息。已有构建产物时，可以单独运行 `pnpm test:demos`。

上传前在预览环境核对首页、Vue 与 uniApp 快速开始、搜索、编辑链接、版本徽章和移动端导航。保留上一版产物用于回滚。
