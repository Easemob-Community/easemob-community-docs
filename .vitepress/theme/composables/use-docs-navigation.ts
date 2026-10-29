import { computed } from 'vue'
import { useData } from 'vitepress'
import { useSidebar } from 'vitepress/theme'
import { getDocsSection, getDocsSectionNav, getProductKey } from '../docs-context'
import { resolveSectionSidebar } from '../docs-navigation'

export { getDocsSidebarIcon, isDocsNavActive, resolveSectionSidebar } from '../docs-navigation'

export function useDocsNavigation() {
  const { frontmatter, page, theme } = useData()
  const { sidebarGroups } = useSidebar()

  const globalNav = computed(() => theme.value.nav ?? [])
  const categories = computed(() => getDocsSectionNav(page.value.relativePath))
  const currentSection = computed(() => getDocsSection(page.value.relativePath))
  const sectionSidebar = computed(() => resolveSectionSidebar(
    sidebarGroups.value,
    currentSection.value,
    getProductKey(page.value.relativePath),
  ))
  const hasSidebar = computed(() => (
    frontmatter.value.sidebar !== false && sectionSidebar.value.length > 0
  ))
  const hasAside = computed(() => {
    if (frontmatter.value.layout === 'home') return false
    if (frontmatter.value.aside != null) return !!frontmatter.value.aside
    return theme.value.aside !== false
  })

  return {
    globalNav,
    categories,
    currentSection,
    sectionSidebar,
    hasSidebar,
    hasAside,
  }
}
