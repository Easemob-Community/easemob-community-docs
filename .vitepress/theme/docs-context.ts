import type { AppIconName } from './components/AppIcon.vue'

export type ProductKey = 'portal' | 'im' | 'uniapp' | 'solutions'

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
}

export interface DocsSectionNavItem extends DocsSection {
  icon: AppIconName
  match: (relativePath: string) => boolean
}

export const productOptions: readonly ProductOption[] = [
  { key: 'portal', label: '社区首页', link: '/', icon: 'layers', description: '浏览环信开发者生态与社区方案' },
  { key: 'im', label: '单群聊 UIKit', link: '/vue/', icon: 'message', description: 'Vue 单群聊界面组件与接入指南' },
  { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/', icon: 'mobile', description: '跨平台移动应用组件与页面指南' },
  { key: 'solutions', label: '解决方案', link: '/solutions/', icon: 'package', description: '面向真实业务场景的技术方案' },
]

export const productRepositories: Readonly<Record<ProductKey, string>> = {
  portal: 'https://github.com/Easemob-Community/easemob-community-docs',
  im: 'https://github.com/Easemob-Community/easemob-uikit-vue',
  uniapp: 'https://github.com/Easemob-Community/easemob-uikit-uniapp',
  solutions: 'https://github.com/Easemob-Community/easemob-community-docs',
}

export function getProductKey(relativePath: string): ProductKey {
  if (relativePath === 'index.md') return 'portal'
  if (relativePath.startsWith('uniapp/')) return 'uniapp'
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

const docsSectionNavigation: Readonly<Record<Exclude<ProductKey, 'portal'>, readonly DocsSectionNavItem[]>> = {
  im: [
    { label: '指南', link: '/guide/quickstart', icon: 'book', match: path => path.startsWith('guide/') },
    { label: '组件', link: '/components/button', icon: 'component', match: path => path.startsWith('components/') },
    { label: 'API', link: '/api/', icon: 'code', match: path => path.startsWith('api/') },
  ],
  uniapp: [
    { label: '开始', link: '/uniapp/guide/quickstart', icon: 'rocket', match: path => /^(quickstart|concepts)\.md$/.test(uniappGuidePage(path)) },
    { label: 'AI 接入 Skills', link: '/uniapp/guide/agent-skills', icon: 'sparkles', match: path => /^(agent-skills|skills-).*\.md$/.test(uniappGuidePage(path)) },
    { label: '页面指南', link: '/uniapp/guide/pages-conversation', icon: 'book', match: path => uniappGuidePage(path).startsWith('pages-') },
    { label: '组件参考', link: '/uniapp/guide/components', icon: 'component', match: path => uniappGuidePage(path).startsWith('components') },
    { label: 'API 与配置', link: '/uniapp/api/', icon: 'code', match: path => path.startsWith('uniapp/api/') || /^(api-|config\.|messaging\.)/.test(uniappGuidePage(path)) },
    { label: '设计与运行', link: '/uniapp/guide/theme-i18n', icon: 'sparkles', match: path => /^(theme-i18n|design-tokens|styling|platform|faq)\.md$/.test(uniappGuidePage(path)) },
    { label: '进阶接入', link: '/uniapp/guide/multi-scenario', icon: 'layers', match: path => /^(multi-scenario|ai-stream|weapp-sdk-subpackage|on-demand|harmony-realdevice-run)\.md$/.test(uniappGuidePage(path)) },
    { label: '示例与版本', link: '/uniapp/guide/demo', icon: 'package', match: path => /^(demo|changelog)\.md$/.test(uniappGuidePage(path)) },
    { label: '界面参考', link: '/uniapp/guide/screenshots', icon: 'file', match: path => uniappGuidePage(path) === 'screenshots.md' },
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
  if (product === 'portal' || relativePath === 'vue/index.md' || relativePath === 'uniapp/index.md') return []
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
      }
    : undefined
}
