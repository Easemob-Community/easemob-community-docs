import type { AppIconName } from './components/AppIcon.vue'

export type ProductKey = 'portal' | 'im' | 'uniapp' | 'callkit' | 'solutions'

export interface ProductOption {
  key: ProductKey
  label: string
  link: string
  icon: AppIconName
  description: string
}

export interface DocsSection {
  label: string
  link: string
  sidebarGroup?: string
  /** 一个分类可以覆盖多个侧边栏分组（uniApp「指南」= 开始 + 功能指南 + … + 更新日志）。 */
  sidebarGroups?: readonly string[]
}

export interface DocsSectionNavItem extends DocsSection {
  icon: AppIconName
  match: (relativePath: string) => boolean
}

export const productOptions: readonly ProductOption[] = [
  { key: 'portal', label: '社区首页', link: '/', icon: 'layers', description: '浏览环信开发者生态与社区方案' },
  { key: 'im', label: '单群聊 UIKit', link: '/vue/', icon: 'message', description: 'Vue 单群聊界面组件与接入指南' },
  { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/', icon: 'mobile', description: '跨平台移动应用组件与页面指南' },
  { key: 'callkit', label: '音视频 CallKit', link: '/callkit/', icon: 'video', description: 'Vue 3 与 uni-app / uni-app x 音视频通话组件与插件' },
  { key: 'solutions', label: '解决方案', link: '/solutions/', icon: 'package', description: '面向真实业务场景的技术方案' },
]

export const productRepositories: Readonly<Record<ProductKey, string>> = {
  portal: 'https://github.com/Easemob-Community/easemob-community-docs',
  im: 'https://github.com/Easemob-Community/easemob-uikit-vue',
  uniapp: 'https://github.com/Easemob-Community/easemob-uikit-uniapp',
  callkit: 'https://github.com/Easemob-Community/easemob-uikit-callkit',
  solutions: 'https://github.com/Easemob-Community/easemob-community-docs',
}

export function getProductKey(relativePath: string): ProductKey {
  if (relativePath === 'index.md' || relativePath === 'source.md') return 'portal'
  if (relativePath.startsWith('uniapp/')) return 'uniapp'
  if (relativePath.startsWith('callkit/')) return 'callkit'
  if (relativePath.startsWith('solutions/')) return 'solutions'
  return 'im'
}

export function getProductRepository(relativePath: string): string {
  return productRepositories[getProductKey(relativePath)]
}

export function getDocsContributionUrl<Page extends { relativePath: string, filePath: string }>(
  page: Page,
  editLink: { pattern?: string | ((page: Page) => string) } | undefined,
  frontmatter: { editLink?: unknown },
): string | undefined {
  if (frontmatter.editLink === false || !editLink) return undefined
  const { pattern = '' } = editLink
  const url = typeof pattern === 'function'
    ? pattern(page)
    : pattern.replace(/:path/g, page.filePath)
  return url || undefined
}

const uniappGuidePage = (relativePath: string) =>
  relativePath.startsWith('uniapp/guide/') ? relativePath.slice('uniapp/guide/'.length) : ''

// 页面 / 组件 / API 各自成树，分别对应顶部「页面 / 组件 / API」；其余 guide 页面都归入「指南」。
const uniappGuideTopic = (relativePath: string) => {
  const page = uniappGuidePage(relativePath)
  if (!page) return false
  return !/^(?:pages-|components|api-|config\.|messaging\.)/.test(page)
}

const uniappApiPage = (relativePath: string) =>
  relativePath.startsWith('uniapp/api/') || /^(?:api-|config\.|messaging\.)/.test(uniappGuidePage(relativePath))

// 分组名与 .vitepress/support/uniapp-docs-ia.mjs 的 uniappGuideGroupOrder 对应：
// 指南一次铺开六组，更新日志因此始终可见（与 Vue 指南侧边栏一致）。
const uniappGuideGroups = ['开始', '功能指南', 'AI 接入 Skills', '设计系统', '平台适配', '更新日志'] as const

const docsSectionNavigation: Readonly<Record<Exclude<ProductKey, 'portal'>, readonly DocsSectionNavItem[]>> = {
  im: [
    { label: '指南', link: '/guide/quickstart', icon: 'book', match: path => path.startsWith('guide/') },
    { label: '组件', link: '/components/button', icon: 'component', match: path => path.startsWith('components/') },
    { label: 'API', link: '/api/', icon: 'code', match: path => path.startsWith('api/') },
  ],
  uniapp: [
    { label: '指南', link: '/uniapp/guide/quickstart', icon: 'book', match: uniappGuideTopic, sidebarGroups: uniappGuideGroups },
    { label: '页面', link: '/uniapp/guide/pages-conversation', icon: 'file', match: path => uniappGuidePage(path).startsWith('pages-'), sidebarGroups: ['页面'] },
    { label: '组件', link: '/uniapp/guide/components', icon: 'component', match: path => uniappGuidePage(path).startsWith('components'), sidebarGroups: ['组件'] },
    { label: 'API', link: '/uniapp/api/', icon: 'code', match: uniappApiPage, sidebarGroups: ['API 与配置'] },
  ],
  callkit: [
    { label: '指南', link: '/callkit/guide/quickstart', icon: 'book', match: path => path.startsWith('callkit/guide/') },
    { label: '组件', link: '/callkit/components/provider', icon: 'component', match: path => path.startsWith('callkit/components/') },
    { label: 'API', link: '/callkit/api/', icon: 'code', match: path => path.startsWith('callkit/api/') },
  ],
  solutions: [
    { label: '总览', link: '/solutions/', icon: 'layers', sidebarGroup: '解决方案总览', match: path => path === 'solutions/index.md' },
    { label: '智能客服', link: '/solutions/customer-service/', icon: 'message', sidebarGroup: '智能客服（客户全场景方案）', match: path => path.startsWith('solutions/customer-service/') },
    { label: '商家多角色会话', link: '/solutions/merchant-multi-role/', icon: 'users', sidebarGroup: '商家多角色会话', match: path => path.startsWith('solutions/merchant-multi-role/') },
    { label: '直播方案', link: '/solutions/livestream-multi-chatroom/', icon: 'sparkles', sidebarGroup: '直播方案', match: path => path.startsWith('solutions/livestream-') || path.startsWith('solutions/private-live/') },
  ],
}

export function getDocsSectionNav(relativePath: string): readonly DocsSectionNavItem[] {
  const product = getProductKey(relativePath)
  if (product === 'portal' || relativePath === 'vue/index.md' || relativePath === 'uniapp/index.md' || relativePath === 'callkit/index.md') return []
  if (product === 'im' && !relativePath.startsWith('guide/') && !relativePath.startsWith('components/') && !relativePath.startsWith('api/')) return []
  return docsSectionNavigation[product]
}

export function getDocsSection(relativePath: string): DocsSection | undefined {
  const section = getDocsSectionNav(relativePath).find(item => item.match(relativePath))
  return section
    ? {
        label: section.label,
        link: section.link,
        ...(section.sidebarGroup ? { sidebarGroup: section.sidebarGroup } : {}),
        ...(section.sidebarGroups ? { sidebarGroups: section.sidebarGroups } : {}),
      }
    : undefined
}
