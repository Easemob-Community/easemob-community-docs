# 环信开发者社区文档站

收录环信解决方案、社区代码生态插件、Vue UIKit 与 uni-app 技术文档的社区文档门户。仓库只维护 VitePress 站壳、共享主题、内容同步和公开边界检查；各 UIKit 的文档正文、示例、API 生成结果与更新日志仍由对应源码仓库维护。

## 仓库关系

```text
easemob-community-docs       # VitePress 站壳与门户构建
easemob-uikit-vue            # Vue 文档：apps/docs/docs.manifest.mjs
easemob-uikit-uniapp         # uniApp 文档：docs/docs.manifest.mjs
easemob-customer-service     # 解决方案文档：easemob-customer-docs/（清单由本仓库 solutions.manifest.mjs 持有）
```

- 社区门户首页由本仓库根目录 `index.md` 持有，通过 `portal.manifest.mjs` 同步到根路径。
- Vue 产品首页位于 `/vue/`，指南和组件继续使用现有根路径，组件 demo 直接编译 Vue 源码。
- uniApp 文档位于 `/uniapp/`，只同步 manifest 显式声明的公开内容。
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
export CUSTOMER_SERVICE_ROOT=/path/to/easemob-customer-service
```

## 安装与开发

```bash
pnpm install
pnpm dev
```

`pnpm dev` 先生成 Vue API / changelog，再同步到 `.content/` 并启动 VitePress。修改源仓库文档后重新运行 `pnpm dev`；不要在同步或构建期间保留 preview 进程，因为同步会重建 `.content/`。

```bash
pnpm test       # 内容同步、路径安全与公开边界测试
pnpm build      # 同步、公开边界检查、完整站点构建、产物边界复查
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

## 发布

目前采用手动构建、手动上传产物的方式。先在预览环境验证首页、Vue 与 uniApp 快速开始、组件 demo、搜索、编辑链接、版本徽章和移动端导航，再切换正式入口，并保留上一版产物用于回滚。源仓库文档变更后，在门户仓库重新执行 `pnpm build` 即可；后续再按需要增加跨仓库自动触发。
