import type { DefaultTheme } from 'vitepress/theme'
import type { AppIconName } from './components/AppIcon.vue'
import type { DocsSection, ProductKey } from './docs-context'

export function resolveSectionSidebar(
  groups: readonly DefaultTheme.SidebarItem[],
  section: DocsSection | undefined,
  product: ProductKey,
): DefaultTheme.SidebarItem[] {
  if (!section || product === 'portal') return []
  if (product === 'im') return [...groups]

  const groupLabel = section.sidebarGroup ?? section.label
  const group = groups.find(item => item.text === groupLabel)
  if (!group) return []
  return group.items ? [...group.items] : group.link ? [group] : []
}

function normalizePath(value: string): string {
  const pathname = value.split(/[?#]/, 1)[0]
  return pathname
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.(?:md|html)$/, '')
    .replace(/\/index$/, '')
}

export function isDocsNavActive(relativePath: string, link: string | undefined): boolean {
  if (!link || /^[a-z][a-z\d+.-]*:/i.test(link)) return false
  return normalizePath(relativePath) === normalizePath(link)
}

const routeIcons: Readonly<Record<string, AppIconName>> = {
  '/guide/quickstart': 'rocket',
  '/uniapp/guide/quickstart': 'rocket',
  '/components/button': 'component',
  '/uniapp/guide/components': 'component',
  '/solutions/': 'layers',
  '/solutions/customer-service/': 'message',
  '/solutions/merchant-multi-role/': 'users',
  '/solutions/livestream-multi-chatroom/': 'sparkles',
}

export function getDocsSidebarIcon(item: DefaultTheme.SidebarItem, depth: number): AppIconName {
  if (item.link && routeIcons[item.link]) return routeIcons[item.link]

  const text = item.text?.toLowerCase() ?? ''
  if (/快速开始|quickstart/.test(text)) return 'rocket'
  if (/组件|button|component/.test(text)) return 'component'
  if (/api|配置|协议|类型/.test(text)) return 'code'
  if (/主题|样式|设计|国际化/.test(text)) return 'sparkles'
  if (/示例|更新日志|版本/.test(text)) return 'package'
  if (/指南|概念|架构/.test(text)) return 'book'
  if (/客服|消息|会话/.test(text)) return 'message'
  if (/角色|用户|联系人/.test(text)) return 'users'
  if (item.items) return 'folder'
  return depth === 0 && !item.link ? 'folder' : 'file'
}
