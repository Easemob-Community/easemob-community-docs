import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import type { HeadConfig } from 'vitepress'
import { withCollapsibleGroups } from './support/sidebar'
import { tokenizeDocsText } from './support/search-tokenizer.mjs'
import { withAccessibleTables } from './support/table-wrapper.mjs'
import { buildUniappGuideSidebar } from './support/uniapp-docs-ia.mjs'

const BAIDU_TONGJI_ID = 'fe4106b5ec311f704294a641def7bbb3'
const vueRoot = resolve(process.cwd(), process.env.VUE_UIKIT_ROOT || '../easemob-uikit-vue')
const uniappRoot = resolve(process.cwd(), process.env.UNIAPP_UIKIT_ROOT || '../easemob-uikit-uniapp')
const callkitRoot = resolve(process.cwd(), process.env.CALLKIT_UIKIT_ROOT || '../easemob-uikit-callkit')
const { default: vueDocs } = await import(
  pathToFileURL(resolve(vueRoot, 'apps/docs/docs.manifest.mjs')).href
)
const { default: uniappDocs } = await import(
  pathToFileURL(resolve(uniappRoot, 'docs/docs.manifest.mjs')).href
)
const { default: callkitDocs } = await import(
  pathToFileURL(resolve(callkitRoot, 'docs/docs.manifest.mjs')).href
)
const { default: solutionsDocs } = await import(
  pathToFileURL(resolve(process.cwd(), 'solutions.manifest.mjs')).href
)
// 根 editLink：门户首页回到本仓库，Vue 首页还原到源仓库 apps/docs/index.md；
// solutions 页面按 manifest entries 映射回各自内容源，保证编辑地址真实可跳转。
// VitePress 会序列化 pattern 函数（必须自包含、不能闭包引用外部变量），
// 因此用 new Function 生成，把 solutions 的 页面→编辑地址 映射以字面量内联进函数体，
// 单一数据源仍是 solutions.manifest.mjs 的 entries。
const solutionsEditMap = Object.fromEntries(
  solutionsDocs.entries.map((entry: { from: string, to: string, editUrlBase?: string }) => [
    entry.to,
    `${entry.editUrlBase || solutionsDocs.editUrlBase}${entry.from}`,
  ]),
)
const vueEditPattern: string = vueDocs.locale.themeConfig.editLink.pattern
const rootEditLinkPattern = new Function(
  'page',
  `const map = ${JSON.stringify(solutionsEditMap)}
const url = map[page.relativePath]
if (url) return url
if (page.relativePath === 'index.md') return 'https://github.com/Easemob-Community/easemob-community-docs/new/main?filename=index.md'
if (page.relativePath === 'source.md') return 'https://github.com/Easemob-Community/easemob-community-docs/edit/main/source.md'
const sourcePath = page.relativePath.startsWith('vue/') ? page.relativePath.slice(4) : page.relativePath
return ${JSON.stringify(vueEditPattern)}.replace(':path', sourcePath)`,
) as (page: { relativePath: string }) => string

// 解决方案属于聚合站层而非某个 UIKit 产品，nav/sidebar 在站壳合并，不动 vue 仓库的 locale；
// GitHub 交给产品感知组件；指南/组件/API 属于 UIKit 产品内部内容（由文档页分类导航承载），
// 壳站顶层导航保持中性：首页 / 产品切换 / 社区（下拉直达热门文章、视频教程、开源项目）/ 获取源码 / 解决方案
const rootLocale = {
  ...vueDocs.locale,
  themeConfig: {
    ...vueDocs.locale.themeConfig,
    nav: [
      ...vueDocs.locale.themeConfig.nav.filter((item: { text: string }) => !['GitHub', '指南', '组件', 'API'].includes(item.text)),
      {
        text: '社区',
        items: [
          { text: '热门文章', link: '/community.html#community-portal-articles', activeMatch: '/community' },
          { text: '视频教程', link: '/community.html#community-portal-videos', activeMatch: '/community' },
          { text: '开源项目', link: '/community.html#community-portal-projects', activeMatch: '/community' },
        ],
      },
      { text: '获取源码', link: '/source.html', activeMatch: '^/source' },
      solutionsDocs.navItem,
    ],
    sidebar: withCollapsibleGroups({
      ...vueDocs.locale.themeConfig.sidebar,
      '/solutions/': solutionsDocs.sidebar,
    }),
    // locale 级 editLink 优先级高于顶层 themeConfig.editLink，必须在这里覆盖
    editLink: {
      text: vueDocs.locale.themeConfig.editLink.text,
      pattern: rootEditLinkPattern,
    },
  },
}

// uniApp 顶部导航不再重复「指南 / 页面 / 组件 / API」——分类条已经承担这段导航，
// 让出的位置给更新日志（与 Vue 指南侧边栏里的更新日志一致，但更早出现），
// 并补齐社区 / 解决方案，让两个产品站的头部保持同一套入口秩序。
const uniappNav = [
  ...uniappDocs.locale.themeConfig.nav.filter((item: { text: string }) => item.text === '首页'),
  { text: '更新日志', link: '/uniapp/guide/changelog', activeMatch: '^/uniapp/guide/changelog' },
  ...rootLocale.themeConfig.nav.filter((item: { text: string }) => ['社区', '获取源码', '解决方案'].includes(item.text)),
]
// 9 个源分组收敛为与 Vue 同构的层级，更新日志从「示例与版本」里独立出来常驻侧边栏。
const uniappSidebar = {
  ...uniappDocs.locale.themeConfig.sidebar,
  '/uniapp/guide/': buildUniappGuideSidebar(uniappDocs.locale.themeConfig.sidebar['/uniapp/guide/']),
}
const callkitNav = [
  ...callkitDocs.locale.themeConfig.nav.filter((item: { text: string }) => item.text === '首页'),
  { text: '更新日志', link: '/callkit/guide/changelog', activeMatch: '^/callkit/guide/changelog' },
  ...rootLocale.themeConfig.nav.filter((item: { text: string }) => ['社区', '获取源码', '解决方案'].includes(item.text)),
]

const config = withMermaid(defineConfig({
  lang: 'zh-CN',
  title: '环信开发者社区文档站',
  description: '环信开发者社区文档站，收录解决方案、社区代码生态插件、Vue UIKit 与 uni-app 技术文档。',
  cleanUrls: false,
  ignoreDeadLinks: [/packages\/uikit/],
  srcExclude: ['chatroom/**'],
  markdown: {
    config: (md) => {
      // GitHub alerts 的默认标题是英文类型名（TIP / WARNING / …）：VitePress 内置插件
      // 在 core 阶段把 `> [!WARNING]` 转成 github_alert_open token 并写入 meta.title，
      // 这里在链条末尾换成中文；手写标题（`> [!WARNING] 数据会丢`）保持原样。
      // 只在标题等于类型名时替换，避免覆盖作者自定义的文案。
      const alertLabels: Record<string, string> = {
        note: '注意',
        tip: '提示',
        info: '说明',
        important: '重要',
        warning: '警告',
        caution: '危险',
        danger: '危险',
      }
      md.core.ruler.push('easemob-alert-labels', (state) => {
        for (const token of state.tokens) {
          if (token.type !== 'github_alert_open' || !token.meta?.type) continue
          const label = alertLabels[token.meta.type]
          if (label && token.meta.title?.toLowerCase() === token.meta.type) {
            token.meta.title = label
          }
        }
      })

      // 表格统一包一层可聚焦滚动区域：宽表在自身容器内横向滚动，
      // 并保留原生 table/thead/tbody 语义；不影响上面的 GitHub Alert 规则。
      withAccessibleTables(md)
    },
  },
  head: [
    ['link', { rel: 'icon', href: '/favicon.png', type: 'image/png' }],
    ...(process.env.NODE_ENV === 'production'
      ? ([
          ['script', { async: '', src: `https://hm.baidu.com/hm.js?${BAIDU_TONGJI_ID}` }],
        ] as HeadConfig[])
      : []),
  ],
  locales: {
    root: rootLocale,
    uniapp: {
      ...uniappDocs.locale,
      themeConfig: {
        ...uniappDocs.locale.themeConfig,
        nav: uniappNav,
        sidebar: withCollapsibleGroups(uniappSidebar),
      },
    },
    callkit: {
      ...callkitDocs.locale,
      themeConfig: {
        ...callkitDocs.locale.themeConfig,
        nav: callkitNav,
        sidebar: withCollapsibleGroups(callkitDocs.locale.themeConfig.sidebar),
      },
    },
  },
  themeConfig: {
    i18nRouting: false,
    logo: { light: '/logo-light.png', dark: '/logo-dark.png' },
    siteTitle: '环信开发者社区文档站',
    outline: {
      // 生成式 API 里的每个配置项都是 H4（如 `#### config.input.mention`），
      // 只到 H3 会让“按配置项定位”只能靠滚动；站内只有 7 个页面用到 H4，整体开销很小。
      level: [2, 4],
      label: '本页目录',
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },
    lastUpdated: {
      text: '最近更新',
      formatOptions: {
        dateStyle: 'medium',
        timeStyle: 'short',
      },
    },
    darkModeSwitchLabel: '外观',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '产品文档',
    search: {
      provider: 'local',
      options: {
        // 默认分词按空格/标点切分，中文长句会整体成为一个 token，导致中文词搜不到；
        // 换成 CJK 二字组合分词（见 support/search-tokenizer.mjs），索引侧与查询侧共用。
        miniSearch: {
          options: {
            tokenize: tokenizeDocsText,
          },
        },
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档',
          },
          modal: {
            noResultsText: '未找到相关结果',
            resetButtonTitle: '清除查询',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },
    footer: {
      message: '基于 VitePress 构建 · 环信开发者社区',
      copyright: `Copyright © 2024-${new Date().getFullYear()} Easemob Community`,
    },
    editLink: {
      text: vueDocs.locale.themeConfig.editLink.text,
      pattern: rootEditLinkPattern,
    },
  },
}))

// vitepress-plugin-mermaid 注入的 optimizeDeps.include 是裸包名（dayjs 等 mermaid 的传递依赖），
// pnpm 严格 node_modules 结构下从站壳根解析不到（dev 启动警告 Failed to resolve dependency），
// 导致 dayjs 未被预打包、浏览器直载 CJS 报 "does not provide an export named 'default'" 白屏。
// 改写为嵌套 include（mermaid > dayjs），从 mermaid 的安装位置解析；
// debug 不是 mermaid 11 的依赖（插件列表为 mermaid 10 时代遗留），直接剔除。
// 同时必须把 mermaid 自身加入 include：它只被插件包内部引用，dev 扫描器发现不到，
// 不预打包则其 dist 内对 fastdom/katex 等 CJS 依赖的裸导入在浏览器端逐个炸同样的问题。
const mermaidTransitiveDeps = new Set([
  '@braintree/sanitize-url',
  'dayjs',
  'cytoscape-cose-bilkent',
  'cytoscape',
])
const optimizeInclude = config.vite?.optimizeDeps?.include
if (Array.isArray(optimizeInclude))
  config.vite!.optimizeDeps!.include = [
    'mermaid',
    ...optimizeInclude.flatMap(dep =>
      mermaidTransitiveDeps.has(dep) ? [`mermaid > ${dep}`] : dep === 'debug' ? [] : [dep]),
  ]

export default config
