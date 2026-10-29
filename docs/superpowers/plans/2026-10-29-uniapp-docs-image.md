# uniApp Docs Image Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用一个可复用图片组件统一 uniApp 公开文档的全部图片，并始终按真实宽高比完整显示。

**Architecture:** 站壳注册 `DocsImage`，上游公开 Markdown 显式提供图片地址、替代文本和真实宽高。组件负责 SSR 比例预留、响应式尺寸、原生加载策略及错误反馈；平台截图组件只负责切换，不再拥有图片样式。

**Tech Stack:** Vue 3 SFC、TypeScript、VitePress、Node test runner、@vue/compiler-sfc。

**Spec:** `docs/superpowers/specs/2026-10-29-uniapp-docs-image-design.md`

## Global Constraints

- 不增加依赖，不直接编辑 `.content`，不回退两个仓库的既有改动。
- 所有图片保留固有比例，不使用 `object-fit: cover`，不设置固定高度。
- 手机竖图 PC 最大宽度 280px；横图与对照图不超过正文容器。
- 所有公开 uniApp Markdown 图片都迁移为 `DocsImage`，尺寸必须与资源真实像素一致。

## Review Focus

- 竖图、横图、近方形图和超长图均按各自宽高比显示；在组件测试中覆盖不同尺寸。
- 首屏主图不应懒加载，其余图片默认懒加载；测试 `eager` 与默认两种输出。
- 加载失败不能留下破图图标或丢失替代说明；测试错误状态。
- 表格中的组件仍须响应单元格宽度；在浏览器验收双图表格。
- SSR 首次输出必须包含真实 `width`／`height`；测试不依赖客户端 `naturalWidth`。

---

### Task 1: `DocsImage` 组件

**Files:**
- Create: `.vitepress/components/DocsImage.vue`
- Modify: `.vitepress/theme/index.ts`
- Modify: `.vitepress/components/UniAppPlatformTabs.vue`
- Modify: `tests/uniapp-platform-tabs.test.mjs`
- Create: `tests/docs-image.test.mjs`

**Interfaces:**
- Produces: `DocsImage` props `{ src: string; alt: string; width: number; height: number; eager?: boolean }`。
- 原生输出包含 `width`、`height`、`alt`、`decoding="async"`；默认 `loading="lazy"`，`eager` 时为 eager 并提升首屏优先级。
- 竖图 `width / height < 0.7` 使用 280px 限宽，其余图片使用正文限宽。

- [ ] **Step 1: 编写失败测试**：SSR 断言真实宽高与比例、默认 lazy、eager、竖图和横图分类；交互渲染断言 loaded/error 状态；样式断言 `height: auto`、280px、无 cover。
- [ ] **Step 2: 运行 `node --test tests/docs-image.test.mjs`**，确认因组件不存在而失败。
- [ ] **Step 3: 实现并注册组件**，从 `UniAppPlatformTabs.vue` 删除固定比例及 `img` 样式，同时更新旧样式测试。
- [ ] **Step 4: 运行 `node --test tests/docs-image.test.mjs tests/uniapp-platform-tabs.test.mjs`**，确认全部通过。

### Task 2: 迁移全部 uniApp 公开图片

**Files:**
- Modify: `/Users/neohuang/Desktop/WorkCommonUse/UIKIT/easemob-uikit-uniapp/docs/` 下 manifest 登记的 14 个含图 Markdown 文件。
- Modify: `/Users/neohuang/Desktop/WorkCommonUse/UIKIT/easemob-uikit-uniapp/.agents/skills/em-public-docs/SKILL.md`
- Test: `tests/docs-image.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `DocsImage` props。
- Produces: 每个公开 Markdown 图片均为 `<DocsImage src="..." alt="..." :width="..." :height="..." />`；首屏主图可添加 `eager`。

- [ ] **Step 1: 编写迁移测试**：遍历 manifest 公开页面，断言无 Markdown 图片语法，所有 `DocsImage` 引用资源存在且宽高等于图片真实像素。
- [ ] **Step 2: 运行迁移测试**，确认现有 Markdown 图片导致失败。
- [ ] **Step 3: 按资源实际尺寸迁移 57 处引用**，更新公开文档图片书写规范。
- [ ] **Step 4: 运行 `node --test tests/docs-image.test.mjs` 与上游 `node scripts/check-docs.mjs`**，确认全部通过。

### Task 3: 完整验收

**Files:**
- Generated only: `.content/`（由现有同步命令生成，不手工编辑）。

- [ ] **Step 1: 运行上游 `node scripts/sync-shots.mjs --check` 与 `node scripts/check-docs.mjs`**。
- [ ] **Step 2: 运行站壳 `pnpm test` 和 `pnpm build`**，确认测试与公开内容构建通过。
- [ ] **Step 3: 浏览器检查 1440px 与 390px 视口**：截图页双平台、含横图/对照图页面、双图表格、加载失败反馈；确认无拉伸、横向溢出或组件泄漏。
- [ ] **Step 4: 检查两个仓库 `git status --short`**，不保留验收产生的临时文件。
