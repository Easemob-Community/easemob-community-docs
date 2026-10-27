import type { DefaultTheme } from 'vitepress/theme'

function collapseItems(items: DefaultTheme.SidebarItem[]): DefaultTheme.SidebarItem[] {
  return items.map(item => ({
    ...item,
    ...(item.items?.length ? { collapsed: true, items: collapseItems(item.items) } : {}),
  }))
}

export function withCollapsibleGroups(sidebar: DefaultTheme.Sidebar): DefaultTheme.Sidebar {
  if (Array.isArray(sidebar)) return collapseItems(sidebar)

  return Object.fromEntries(
    Object.entries(sidebar).map(([path, items]) => [path, collapseItems(items)]),
  )
}
