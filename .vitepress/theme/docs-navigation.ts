import type { DefaultTheme } from 'vitepress/theme'
import type { AppIconName } from './components/AppIcon.vue'
import type { DocsSection, ProductKey } from './docs-context'

export function resolveSectionSidebar(
  groups: readonly DefaultTheme.SidebarItem[],
  section: DocsSection | undefined,
  product: ProductKey,
): DefaultTheme.SidebarItem[] {
  if (!section || product === 'portal') return []
  if (product === 'im' || product === 'callkit') return [...groups]

  const labels = section.sidebarGroups?.length
    ? section.sidebarGroups
    : [section.sidebarGroup ?? section.label]
  const matched = groups.filter(item => labels.includes(item.text))
  if (matched.length === 0) return []

  // 单组分类直接铺开条目（solutions 方案、uniApp 页面/组件/API）；
  // 跨组分类保留分组标题，否则 20+ 条平铺会重新变成一锅粥。
  if (matched.length === 1) {
    const [group] = matched
    return group.items ? [...group.items] : group.link ? [group] : []
  }
  return matched.map(item => ({ ...item }))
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

function normalizeHashValue(value: string | undefined): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  }
  catch {
    return value
  }
}

function getLinkHash(link: string | undefined): string {
  if (!link) return ''
  const index = link.indexOf('#')
  return index < 0 ? '' : normalizeHashValue(link.slice(index))
}

export interface NavActiveContext {
  relativePath: string
  routePath: string
  hash?: string
}

/**
 * 顶部导航的选中判定。
 *
 * 同一个页面可以有多个 hash 入口（社区下拉就是三个锚点），因此含 hash 的链接
 * 必须同时满足「属于当前页面」和「hash 命中」，否则会在 /community.html 上
 * 三项同时高亮。分组只要有子项属于当前页面就高亮，让「社区」在社区页保持选中。
 */
export function isNavItemActive(
  item: DefaultTheme.NavItem,
  context: NavActiveContext,
): boolean {
  if ('items' in item) {
    return item.items.some((child) => {
      const link = 'link' in child ? child.link : undefined
      if (isDocsNavActive(context.relativePath, link)) return true
      // 子项声明的 activeMatch 只用于点亮父级分组（例如社区下拉在 /community 下保持选中）。
      if (child.activeMatch && new RegExp(child.activeMatch).test(context.routePath)) return true
      return isNavItemActive(child, context)
    })
  }

  const link = 'link' in item ? item.link : undefined
  const linkHash = getLinkHash(link)
  const currentHash = normalizeHashValue(context.hash)

  if (linkHash)
    return isDocsNavActive(context.relativePath, link) && linkHash === currentHash

  if (item.activeMatch)
    return new RegExp(item.activeMatch).test(context.routePath)

  return isDocsNavActive(context.relativePath, link)
}

const routeIcons: Readonly<Record<string, AppIconName>> = {
  '/guide/quickstart': 'rocket',
  '/uniapp/guide/quickstart': 'rocket',
  '/callkit/guide/quickstart': 'rocket',
  '/callkit/components/provider': 'component',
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
  if (/通话|音视频|事件桥/.test(text)) return 'video'
  if (/角色|用户|联系人/.test(text)) return 'users'
  if (item.items) return 'folder'
  return depth === 0 && !item.link ? 'folder' : 'file'
}
