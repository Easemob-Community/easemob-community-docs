# 平台切换、目录一致性与代码组一致性 · 实施计划

> 来源：2026-11-23 对 [AgoraIO/docs-portal](https://github.com/AgoraIO/docs-portal)（main @ `ba318a8`）的研究。该站是 TanStack Start + Fumadocs + React，技术栈不可移植；本计划只抽取其中的**信息模型与产品行为**，在现有 VitePress 站壳内实现。
>
> 执行方式：本文档是唯一需求来源。按 Task 1 → Task 6 顺序实施，每个 Task 完成代码、测试与对应验收后再进入下一个，不要只输出建议。
>
> 状态：已实施（2026-11-23），实施偏差见 §10。

## 0. 一句话目标

让「平台」成为站点的**一等维度**：一个偏好来源、可分享的地址、切换后目录与锚点始终正确，并补齐代码组的一致性能力；同时不改上游内容语法、不引入新依赖。

## 1. 研究结论与取舍

| Agora 机制 | 结论 | 对应 |
| --- | --- | --- |
| 平台偏好单一来源（localStorage + 事件 + `data-platform`） | **做** | Task 1 / 2 |
| 页内平台块由构建期合并、页头 tab 统一控制 | 暂不做（触发条件见 §8） | Phase 2 |
| 目录跟随可见内容（`hidden` / `inert` / 非活动 `tabpanel` 过滤 + `MutationObserver`） | **做**（修现有缺陷） | Task 3 |
| hash 落在非活动面板时自动切平台 | **做** | Task 3 |
| 代码 tab 整页同步 / 深链 / 滚动锚定 | 只做「同页同步 + 标题校验」 | Task 4 |
| header 平台 tab 溢出测量、More 下拉 | 不做（平台 ≤ 3 时无收益） | — |
| 双区域构建、静态 payload、route-html、legacy redirect、Algolia | 不做（万页级复杂度，VitePress SSG 已覆盖） | — |
| copy for AI、版本切换、feedback | 不做（与本计划无关，另立需求） | — |

判断依据：本站唯一平台化内容目前是 `uniapp/guide/screenshots.md`（Android / HarmonyOS 两平台、约 40 张截图），但 uni-app 侧的平台差异（鸿蒙、小程序）会持续增长；先把**机制**建好，内容扩展时不再返工。代码组同理：本站目前 0 处使用，先具备能力并加校验，避免后续各仓库各写一套。

## 2. 目标与非目标

### 2.1 目标

- 平台偏好跨页面、跨标签页、跨刷新保持一致，且不被不支持该平台的页面擦除。
- 平台选择可分享：地址栏体现当前平台，外部链接可直接打开指定平台。
- 切换平台后本页目录正确、锚点可达、键盘与读屏可用。
- 代码组（`::: code-group`）在同一页内同标签组联动，且缺少标题时构建期报错。
- 全部行为有 `node:test` 覆盖；不新增 npm 依赖；不改 `.content/` 与上游正文仓库。

### 2.2 非目标

- 不做页面级多平台整篇切换（`layout: platform-group` 类似物）。
- 不把平台切换提升到页头导航；不改产品切换（`UiKitDocsSwitcher`）语义。
- 不迁移任何 Markdown 正文到新语法；不要求 uniApp 仓库改文件。
- 不做版本切换、A/B、埋点看板。
- 不改 `cleanUrls: false`、路由、CDN 兜底与更新提示逻辑。

## 3. 现状基线与已知缺陷

| 事实 | 位置 |
| --- | --- |
| 平台写死为 `android` / `harmony`，状态是组件内 `ref`，默认永远 Android | `.vitepress/components/UniAppPlatformTabs.vue:4-12` |
| 非活动面板 `v-if` 销毁，无持久化、无 URL 同步 | 同上 `:60-73` |
| 目录只在挂载与路由更新时刷新，无 DOM 监听 | `.vitepress/theme/composables/use-docs-toc.ts:48-66` |
| 截图页两个平台各有一份 `## 核心界面` / `## 页面主流程` | `.content/uniapp/guide/screenshots.md`（同步产物） |
| VitePress 对重复标题去重为 `核心界面`、`核心界面-1` | `node_modules/vitepress` 的 anchor 插件（`uniqueSlugStartIndex`） |
| 站点 0 处 `::: code-group`；代码块无标题 | `.content` 全量检索 |
| 现有测试锁定：默认仅渲染 Android 面板、id/ARIA/类名、44px 热区、reduced-motion、不得含 `aspect-ratio`/`img` | `tests/uniapp-platform-tabs.test.mjs` |

由此产生的可复现缺陷：

1. 切到 HarmonyOS 后目录仍是 Android 的标题集合，直到路由变化才刷新。
2. 直接访问 `#核心界面-1`（HarmonyOS 的标题）时默认渲染 Android，锚点为空。
3. 偏好不记忆：刷新、跨页、跨标签页都回到 Android。

## 4. 关键决策

| 编号 | 决策 | 被否方案与原因 |
| --- | --- | --- |
| D1 | 平台地址用查询参数 `?platform=harmony`，切换时 `history.replaceState` | 路径式 `/page/harmony`：与 `cleanUrls:false` + OSS/CDN 目录索引冲突（README 已记录该坑），且需要额外改路由与兜底 |
| D2 | 面板**保留挂载**，非活动面板 `hidden` + `inert` + `aria-hidden`，CSS 不参与显隐 | `v-if` 销毁：锚点不可达、页内查找跨平台失效；代价是 DOM 体积（图片均 `loading="lazy"`，可接受）。需同步修改 1 条旧断言并说明 |
| D3 | 偏好是**全局**的；页面不支持该平台时回退到本页默认，且**不擦除**已存偏好 | 页面级偏好：与「一个平台维度贯穿全站」冲突，且多页面各自记忆会让用户困惑 |
| D4 | SSR 渲染默认平台；`onMounted` 时再应用 query / localStorage | setup 阶段读 storage 会造成 hydration mismatch；`onMounted` 在浏览器绘制前执行，无可感知闪烁 |
| D5 | 不新增依赖；复用 VitePress 内置 `::: code-group` 与 `getHeaders` | 引入 Fumadocs / shiki 插件：与 Vue 栈不兼容，且站点只需三个行为 |
| D6 | 目录以 DOM 为唯一事实来源，`getHeaders` + 可见性过滤 + `MutationObserver` | 构建期生成目录：无法感知 tab/手风琴状态（Agora 也采用「服务端 canonical + 客户端重算」） |
| D7 | 平台注册表与解析逻辑放 `support/*.mjs`（纯函数、可测），Vue 侧只做薄封装 | 全部写在 SFC 内：Node 测试难以直接覆盖，且后续 markdown 校验脚本无法复用 |

## 5. 实施任务

依赖关系：Task 1 → Task 2 → Task 3；Task 4、Task 5 可在 Task 2 之后并行；Task 6 最后。

| Task | 内容 | 预估 | 依赖 |
| --- | --- | --- | --- |
| 1 | 平台注册表 + 偏好纯函数 + 测试 | 0.5 人日 | — |
| 2 | 组件数据化 + 查询参数 + 断言更新 | 1 人日 | 1 |
| 3 | 目录可见性重算 + 锚点自愈 | 1 人日 | 2 |
| 4 | 代码组同页同步 | 0.5 人日 | — |
| 5 | 内容校验脚本 + 书写规范 | 0.5 人日 | 2 |
| 6 | 全量验收与浏览器检查 | 0.5 人日 | 全部 |
| 合计 | — | **4 人日** | — |

---

### Task 1：平台注册表与偏好解析

**Files**

- Create: `.vitepress/support/platforms.mjs`
- Create: `.vitepress/support/platform-preference.mjs`
- Create: `tests/platform-preference.test.mjs`

**Interfaces**

```js
// platforms.mjs
export const PLATFORM_STORAGE_KEY = 'easemob:platform:v1'
export const PLATFORM_EVENT = 'easemob:platform-change'
export const PLATFORM_QUERY_KEY = 'platform'
export const PLATFORMS = [
  { key: 'android', label: 'Android' },
  { key: 'harmony', label: 'HarmonyOS' },
]
export const PLATFORM_KEYS = PLATFORMS.map(item => item.key)
export function isPlatformKey(value)            // 严格等于注册表 key
export function normalizePlatform(value)        // 别名：'harmonyos' -> 'harmony'，未知返回 undefined
export function getPlatformLabel(key)           // 未知 key 返回 undefined，不回退拼音/英文
```

```js
// platform-preference.mjs
export function resolvePlatform({ available, requested, stored, fallback })
// 优先级：requested（合法且在 available）> stored（在 available）> fallback（在 available）> available[0]
// available 为空返回 undefined；不做任何 I/O
export function readStoredPlatform(storage)     // storage: { getItem } 或 null；异常/未知 key 返回 undefined
export function writeStoredPlatform(storage, platform) // 忽略异常
export function readPlatformQuery(search, available)   // 入参为 location.search；忽略 hash 与其它参数
export function buildPlatformHref(href, platform, available)
// 仅改查询参数：保留 path/hash/其它参数；platform 无效或未在 available 时删除该参数；返回字符串
```

**Steps**

- [ ] **Step 1：先写失败测试。** 覆盖：注册表 key 唯一且顺序稳定；`resolvePlatform` 的四级优先级与「不支持时回退但不返回 undefined」；`readPlatformQuery` 对大小写、空值、未知值、带 hash 的处理；`buildPlatformHref` 保留其它 query 与 hash、无效平台移除参数；`readStoredPlatform` 在 storage 抛错时静默。
- [ ] **Step 2：运行 `node --test tests/platform-preference.test.mjs`**，确认因模块缺失失败。
- [ ] **Step 3：实现两个模块**，纯函数、无 `window`/`document` 引用；storage 以参数注入，便于测试。
- [ ] **Step 4：再跑测试**，并执行 `pnpm test` 确认无回归。

**Definition of Done**：`node --test tests/platform-preference.test.mjs` 全绿；`support/*.mjs` 不 import 任何 Vue/浏览器 API。

---

### Task 2：组件数据化、查询参数与持久化

**Files**

- Modify: `.vitepress/components/UniAppPlatformTabs.vue`
- Create: `.vitepress/theme/composables/use-platform-tabs.mjs`（实施时改为 `.mjs`，见 §10）
- Modify: `tests/uniapp-platform-tabs.test.mjs`

**Interfaces**

```ts
// use-platform-tabs.ts —— 只做浏览器副作用，决策全部下沉到 Task 1
export function usePlatformTabs(options: {
  available: string[]        // 来自 props，已规范化
  fallback: string           // props.default 或 available[0]
  persist: boolean
  syncQuery: boolean
}): {
  platform: Ref<string>
  setPlatform(next: string, source?: 'user' | 'init'): void
}
```

组件公开契约（**保持向后兼容，上游 Markdown 无需改动**）：

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `platforms` | string（逗号分隔） | `android,harmony` | 平台 key，必须在注册表内 |
| `default` | string | `platforms[0]` | 本页回退平台 |
| `persist` | boolean | `true` | 写入 localStorage 并广播 |
| `syncQuery` | boolean | `true` | 切换时 `replaceState` 更新 `?platform=` |
| `label` | string | `选择平台` | `role="tablist"` 的 `aria-label` |
| slot `#<key>` | — | — | 每个平台一个具名插槽 |
| emit `update:platform` / `change` | string | — | 值变化时触发一次 |

DOM 契约（保留现有类名与 id 规则，新增数据属性）：

- 容器 `.uniapp-platform-tabs`，`data-platform-tabs`、`data-platform="<active>"`。
- tab：`id="uniapp-platform-tab-<key>"`、`role="tab"`、`aria-selected`、`aria-controls`、roving tabindex、ArrowLeft/Right/Home/End。
- panel：`id="uniapp-platform-panel-<key>"`、`role="tabpanel"`、`aria-labelledby`、`data-platform-panel="<key>"`；**非活动面板保留在 DOM**，带 `hidden`、`inert`、`aria-hidden="true"`；活动面板三者均不出现。
- 组件样式若给面板声明了 `display`，必须补 `.uniapp-platform-tabs__panel[hidden] { display: none; }`，并在样式测试中断言该规则存在（否则 `hidden` 会被类样式覆盖）。

**Steps**

- [ ] **Step 1：更新测试契约。** 把「默认仅渲染 Android」改为：SSR 同时包含两个面板的文本；活动面板无 `hidden`/`inert`，非活动面板三者齐全；默认 `aria-selected` 仍在 Android；键盘、44px 热区、reduced-motion、无 `aspect-ratio`/`img` 断言保留。新增：传入 `platforms="android,harmony"` 时 tab 顺序与注册表一致；缺少某个 slot 时不渲染该 tab（并留 dev 警告）。
- [ ] **Step 2：运行测试确认失败**（旧断言与新行为冲突）。
- [ ] **Step 3：实现组件与 composable。**
  - `available` = `props.platforms` 规范化后与 `useSlots()` 求交集；为空时回退注册表前两项并在 dev 下 `console.warn`。
  - 初始值 = `fallback`（SSR 稳定）；`onMounted`：`resolvePlatform({ available, requested: readPlatformQuery(location.search), stored: readStoredPlatform(localStorage), fallback })`，随后 `setPlatform(resolved, 'init')`；`init` 只更新状态与 `data-platform`，不改地址；仅当 `requested`（URL）生效时回写 storage（外部深链代表用户意图），来自 storage/fallback 时不回写。
  - `setPlatform`：更新 ref → 写 storage（`persist`）→ `replaceState`（`syncQuery`）→ emit。
  - 监听 `PLATFORM_EVENT`（同页其它实例）与 `storage`（跨标签页），仅当目标平台在 `available` 内才应用。
  - 保留现有 `@keydown` 行为；`focus()` 逻辑不变。
- [ ] **Step 4：运行 `node --test tests/uniapp-platform-tabs.test.mjs tests/platform-preference.test.mjs`，再跑 `pnpm test`。**

**Definition of Done**：截图页无需任何内容改动即可获得持久化与 `?platform=` 能力；`pnpm test` 全绿。

---

### Task 3：目录跟随可见内容 + 锚点自愈

**Files**

- Create: `.vitepress/support/toc-visibility.mjs`
- Modify: `.vitepress/theme/composables/use-docs-toc.ts`
- Modify: `.vitepress/components/UniAppPlatformTabs.vue`（锚点自愈）
- Create: `tests/toc-visibility.test.mjs`

**Interfaces**

```js
// toc-visibility.mjs —— 纯函数，元素以鸭子类型注入，便于 Node 测试
export function isHiddenFromToc(element)
// 沿 parentElement 向上检查：hidden / aria-hidden="true" / inert /
// role="tabpanel" 且 data-state="inactive" / role="region" 或 SECTION 且 data-state="closed"
export function filterHeaderTree(items, isHidden)
// items 为 getHeaders 的 MenuItem 树；命中 isHidden 的标题连同其子树一并剔除，保持层级
```

**Steps**

- [ ] **Step 1：写失败测试。** 用 `{ hidden, attributes, parentElement }` 造型的假元素覆盖：自身 hidden、祖先 hidden、`aria-hidden`、`inert`、非活动 tabpanel、关闭的 section、嵌套两级后父隐藏整棵剔除、兄弟保留且层级不变。
- [ ] **Step 2：运行 `node --test tests/toc-visibility.test.mjs` 确认失败。**
- [ ] **Step 3：实现纯函数；改造 `use-docs-toc.ts`。**
  - `refresh()` 改为 `headers.value = filterHeaderTree(getHeaders(range), isHiddenFromToc)`。
  - 在 `onMounted` 内对 `#doc-content`（不存在时 `.VPDoc`）建立 `MutationObserver`，监听 `childList: true, subtree: true, attributes: true, attributeFilter: ['hidden','aria-hidden','inert','data-state']`；用 `requestAnimationFrame` 合并刷新；`onBeforeUnmount` 断开。
  - 保留现有滚动监听与 `resolveActiveTocHash`，不得改变 `getScrollOffset()` 语义。
- [ ] **Step 4：锚点自愈。** 在组件 `onMounted` 与 `hashchange` 中：解析 `location.hash`；若 `document.getElementById(id)` 存在且位于某个 `[data-platform-panel]`，切到该面板；`syncQuery` 为真时用 `replaceState` 把 `?platform=` 同步为该面板（保持 hash 不变，避免地址与实际内容不一致）；`nextTick` 后 `scrollIntoView({ block: 'start' })`；找不到时保持现状。
- [ ] **Step 5：跑测试 + `pnpm dev` 手工验证**（切平台目录即时变化；`#核心界面-1` 打开即为 HarmonyOS）。

**Definition of Done**：切平台不刷新页面即可看到目录更新；两个平台各自的锚点都能打开；无控制台报错。

---

### Task 4：代码组同页同步

**Files**

- Create: `.vitepress/support/code-group.mjs`（纯函数：`codeGroupKey`、`pickSyncedIndex`）
- Create: `.vitepress/theme/composables/use-code-group-sync.ts`
- Modify: `.vitepress/theme/Layout.vue`（`setup` 内调用一次）
- Create: `tests/code-group-sync.test.mjs`

**Interfaces**

```ts
// use-code-group-sync.ts
export function useCodeGroupSync(): void
// 挂载后委托监听 document 的 'change'；
// 命中 .vp-code-group input[type="radio"] 时：
//   key = 同组 label 的 data-title 依序 join('\u001f')
//   同页所有 .vp-code-group 中 key 相同的组，选中与触发项同序号的 radio
// 卸载时移除监听；SSR 阶段不执行
```

**Steps**

- [ ] **Step 1：写失败测试。** 覆盖 `codeGroupKey(labels: string[])`（顺序敏感、空数组返回空串）与 `pickSyncedIndex(labels, target)`（找不到返回 -1，重复 label 取首个）。
- [ ] **Step 2：实现同步器。** 用事件委托，避免为每个组单独绑定；不读写 localStorage（同页同步足够，Agora 的跨页偏好对代码语言不适用）。
- [ ] **Step 3：接入 `Layout.vue`**，仅在 `isDocsLayout` 为真时调用（`Content`/home 分支不需要）。
- [ ] **Step 4：手工验证。** 在 `.content` 内临时新建一页（**验收后删除，不提交**）写两个 label 集相同的 `::: code-group`，确认切换一组另一组跟随；跑 `pnpm test`。

**Definition of Done**：同页同 label 集合的代码组联动；不同 label 集合互不影响；无新依赖。

---

### Task 5：内容校验与书写规范

**Files**

- Create: `scripts/platform-authoring.mjs`（导出纯校验函数，供脚本与测试共用）
- Modify: `scripts/check-content.mjs`
- Create: `tests/platform-authoring.test.mjs`
- Modify: `README.md`（新增「平台与代码组书写约定」小节）
- Modify: `.kimi-code/skills/community-docs-design/SKILL.md`（tabs 条目后补充：平台切换必须单一偏好、可分享 URL、目录跟随可见内容）

**校验规则**

1. `<UniAppPlatformTabs ...>...</UniAppPlatformTabs>` 块内 `<template #key>` 的 key 必须在注册表内、数量 ≥ 2、且与 `platforms` prop（若提供）一一对应，不得重复。
2. 平台块必须位于页面顶层（缩进为 0 且不在列表/引用内），不得嵌套另一个平台块。
3. `::: code-group` 内每个代码围栏必须带 `[title]`，否则构建失败并给出行号。
4. 校验只读 `.content/`，不修改内容；错误信息格式 `file:line message`，与现有构建门禁一致。

**Steps**

- [ ] **Step 1：写失败测试**，用内联字符串 fixtures 覆盖每条规则的正反例（不改文件系统）。
- [ ] **Step 2：实现 `assertPlatformAuthoring(contentRoot)`，在 `check-content.mjs` 中调用**（`pnpm build` 已包含该步骤）。
- [ ] **Step 3：`pnpm content:sync && pnpm content:check`** 确认现存内容全部通过（当前只有 `screenshots.md` 一处）。
- [ ] **Step 4：补文档**：README 增加平台块与代码组的写法、`platforms` 取值来源、URL 语义（`?platform=`）。

**Definition of Done**：故意写错 slot 名 / 缺标题的 code-group 时 `pnpm build` 失败且定位到文件行。

---

### Task 6：全量验收

- [ ] `pnpm test` 全绿（含新增 4 个测试文件）。
- [ ] `pnpm content:sync && pnpm build` 成功；产物边界检查通过。
- [ ] 浏览器 1440px：`/uniapp/guide/screenshots` 默认 Android；切 HarmonyOS 后目录、锚点、`?platform=harmony` 均正确；刷新保持；新开标签页保持。
- [ ] 浏览器 390px：tab 热区 ≥ 44px、可键盘操作、抽屉内目录同步、无横向溢出。
- [ ] 无障碍：`aria-selected`、`aria-controls`、`aria-labelledby` 正确；非活动面板不可聚焦（`inert`）。
- [ ] 深链：`?platform=harmony#核心界面-1` 直接打开 HarmonyOS 并滚动到标题。
- [ ] `git status --short` 不包含验收临时页、`.content` 变更或截图。

## 6. 风险与回滚

| 风险 | 影响 | 处置 |
| --- | --- | --- |
| 旧测试断言与新 DOM 契约冲突 | CI 红 | Task 2 明确更新断言并附理由；断言只放宽「面板数量」，收紧「活动态属性」 |
| 保留挂载导致 DOM/图片变多 | 首屏变慢 | 图片全部 `loading="lazy"`；若截图页 LCP 明显劣化，回退为 `v-if`，同时 Task 3 的锚点自愈需改为「逐个平台探测目标标题」，预算 +0.5 人日 |
| 隐藏面板内重复标题 id 被去重（`-1`） | 锚点指向偏移 | 已由 D2 + Task 3 覆盖；测试固定「两个平台各自锚点可打开」 |
| 偏好与页面支持集不一致（未来出现新平台页） | 空白面板 | `resolvePlatform` 必须回退到 `available[0]`；单测覆盖 |
| `replaceState` 与 VitePress 路由互相干扰 | 后退/前进异常 | 只用 `replaceState`，不 pushState，不触发路由；不监听 `popstate` |
| 校验脚本误伤上游内容 | 构建阻塞 | 规则先只对 `UniAppPlatformTabs` 与 `code-group` 生效；新增规则先在预览分支跑全量 |

回滚粒度：Task 1/3/4 可独立回滚（纯新增模块 + 一处调用点）；Task 2 回滚需同时还原 `tests/uniapp-platform-tabs.test.mjs`。

## 7. 明确不做（本计划范围外）

- 页面级 `platform-group` 整篇切换、页头平台 tab、平台徽章。
- 平台内容按平台导出 Markdown / llms.txt。
- 版本切换、API 参考双栏布局调整。
- 代码组跨页面记忆、代码组深链自动切换（当前收益不足）。
- 任何 React/MDX/Fumadocs 组件迁移。

## 8. Phase 2（未排期）：构建期平台块

**触发条件（满足任一再启动）**

- 平台差异内容覆盖 ≥ 3 个页面，或单个页面需要 ≥ 3 个平台。
- 出现同一段落/步骤需要按平台分叉、内联 tab 不够用的页面。

**设计草案**

1. 新增 markdown-it 容器 `::: platform android` / `::: platform harmony`，连续容器在 `markdown.config` 的 core 阶段合并为 `<PlatformGroup platforms="...">`（构建期分组，作者不再手写包裹标签）。
2. 复用 Task 1 注册表与 Task 5 校验；新增错误：未知 key、重复 key、单组 1 个平台、嵌套。
3. 页头 tab 由「本页 `platforms` frontmatter 或自动提取」注入 `DocsLayout` 的 `doc-before` 槽位，与页内组共享同一偏好（`usePlatformTabs`）。
4. 目录与锚点直接复用 Task 3，无需改动。
5. 与上游约定：语法先落到 `easemob-uikit-uniapp/docs` 的公开文档规范，再在本仓库同步期校验。

## 9. 附录：Agora 机制对照

| 能力 | Agora 实现（repo 相对路径） | 本计划对应 |
| --- | --- | --- |
| 平台注册表 / 别名 / 规范优先级 | `src/lib/platforms/registry.ts` | Task 1 |
| 偏好存储 + 事件 + `data-platform` | `src/lib/platforms/preference.ts` | Task 1 / 2 |
| 偏好解析优先级 | `src/lib/platforms/context.ts`（`resolvePlatformContext`） | Task 1 |
| 连续平台块构建期合并 | `src/lib/platforms/remark-platform-content.ts`、`mdx-groups.ts` | Phase 2 |
| 页头 tab + 溢出 More | `src/components/mdx/PlatformTabsGroup.tsx:344-760` | 不做 |
| 平台切换写 URL | `PlatformTabsGroup.tsx:1187`、`src/lib/platforms/route.ts` | Task 2（改查询参数） |
| hash 命中隐藏面板自动切换 | `PlatformTabsGroup.tsx:150-210` | Task 3 |
| 目录按可见性重算 | `src/components/docs-shell/DocsContent.tsx:1045-1071`、`1404-1430` | Task 3 |
| 代码 tab 同页同步 | `src/components/mdx.tsx:832-850`、`1193-1307` | Task 4 |
| 代码 tab 深链 / 滚动锚定 | `src/components/mdx.tsx:707-757`、`useTabScrollAnchor.ts` | 不做 / 视需要 |
| 写作规范 | `docs/agents/markdown-authoring-standard.md` | Task 5 |
| 平台内容导出 | `src/lib/platforms/processed-text.ts` | 不做 |

## 10. 实施记录（2026-11-23）

| Task | 落地文件 | 说明 |
| --- | --- | --- |
| 1 | `.vitepress/support/platforms.mjs`、`platform-preference.mjs`、`tests/platform-preference.test.mjs` | 9 项单测覆盖优先级、别名、storage 异常与 URL 构造 |
| 2 | `.vitepress/components/UniAppPlatformTabs.vue`、`.vitepress/theme/composables/use-platform-tabs.mjs`、`tests/uniapp-platform-tabs.test.mjs` | 双面板保留挂载；组合式函数用 `.mjs`（仓库已有 `useCheckUpdates.mjs` 先例；当前 Node 侧 SFC 测试 harness 通过 import 改写加载相对模块，`.ts` 无法被原生 import） |
| 3 | `.vitepress/support/toc-visibility.mjs`、`.vitepress/theme/composables/use-docs-toc.ts`、`.vitepress/theme/styles/content.css`、`tests/toc-visibility.test.mjs` | MutationObserver 监听 `hidden/aria-hidden/inert/data-state`，下一帧重算；锚点自愈并入 `use-platform-tabs.mjs` 的 `revealHashTarget`，命中隐藏面板时同步 `?platform=`。实测发现两个问题并修复：① 与 VitePress 首屏 hash 滚动存在竞态，改为切换后 0/150/400ms 收敛并校验 hash 未变；② 标题会贴到吸顶头下方，改为测量 `.site-header` / `.docs-section-nav` 的真实底边并加 `scroll-margin-top` 兜底 |
| 4 | `.vitepress/support/code-group.mjs`、`.vitepress/theme/composables/use-code-group-sync.ts`、`Layout.vue`、`tests/code-group-sync.test.mjs` | 同步时对目标 radio 调用 `click()`，复用 VitePress 官方 `.active` 块切换（直接赋值 `checked` 不会切内容），`syncing` 标记阻断递归 |
| 5 | `scripts/platform-authoring.mjs`、`scripts/check-content.mjs`、`tests/platform-authoring.test.mjs`、`README.md`、`.kimi-code/skills/community-docs-design/SKILL.md` | 校验平台块与 code-group 标题；`pnpm content:check` 与 `pnpm build` 均执行 |
| 6 | — | `pnpm test` 209 项通过；`pnpm build` 通过（内容同步、平台校验、VitePress 构建、产物边界复查） |

### 浏览器验证（headless Chrome + CDP，2026-11-23）

| 场景 | 结果 |
| --- | --- |
| 默认进入 `/uniapp/guide/screenshots` | Android 选中，HarmonyOS 面板 `hidden + inert`，目录仅 Android 标题 |
| 真实点击 HarmonyOS | 地址变为 `?platform=harmony`，`localStorage=harmony`，目录切为 `核心界面-1` / `聊天-长按菜单` 等 HarmonyOS 标题 |
| 同 profile 重新加载 | 仍为 HarmonyOS（偏好记忆） |
| 干净 profile 打开 `#核心界面-1` | 自动切 HarmonyOS；标题距视口顶 76px（800px 视口）/ 125px（1440px 视口），避开吸顶头 |
| 390×844 | tab 高 44px、无横向溢出、可切换 |
| 代码组（临时页，验证后删除） | 点击第一组 `pnpm` 后，第二组同步选中 `pnpm` 且内容块切换到 `pnpm add beta` |

仍待人工确认：真实读屏软件、reduced-motion 视觉表现、Safari / Firefox 下的平滑滚动差异。

### 补充修复（2026-11-23，与平台切换无关）

社区下拉三个锚点共用 `activeMatch: '/community'`，而 `isItemActive` 对每个子项都执行该正则，导致 `/community.html` 上三项同时高亮、点击任一锚点后依旧全部高亮。

- 抽取 `isNavItemActive(item, { relativePath, routePath, hash })` 到 `.vitepress/theme/docs-navigation.ts`：含 hash 的链接必须同时满足「属于当前页面」与「hash 命中」；子项的 `activeMatch` 只用于点亮父级分组。
- `SiteHeaderNav.vue` 用 `hashchange` + `route.hash` 维护当前锚点。
- 新增 `tests/docs-header-nav-active.test.mjs`（7 项）；浏览器实测：默认只有「社区」高亮，点「视频教程」后仅该项高亮，再点「热门文章」正确切换。
