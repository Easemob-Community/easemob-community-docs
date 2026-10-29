import { nextTick, onBeforeUnmount, onMounted, shallowRef, ref } from 'vue'
import type { Ref } from 'vue'
import { getScrollOffset, onContentUpdated, useData } from 'vitepress'
import { getHeaders } from 'vitepress/dist/client/theme-default/composables/outline.js'
import type { MenuItem } from 'vitepress/dist/client/theme-default/composables/outline.js'
import { resolveActiveTocHash } from '../docs-toc'

export function useDocsToc(container: Ref<HTMLElement | undefined>) {
  const { frontmatter, theme } = useData()
  const headers = shallowRef<MenuItem[]>([])
  const activeHash = ref<string | null>(null)
  const markerTop = ref(6)
  let frame = 0

  function flatten(items: MenuItem[]): MenuItem[] {
    return items.flatMap(item => [item, ...(item.children ? flatten(item.children) : [])])
  }

  function updateActive() {
    frame = 0
    const positions = flatten(headers.value).map(item => ({
      link: item.link,
      top: item.element.getBoundingClientRect().top + window.scrollY,
    })).sort((a, b) => a.top - b.top)
    activeHash.value = resolveActiveTocHash(
      positions,
      window.scrollY,
      window.innerHeight,
      document.body.offsetHeight,
      getScrollOffset(),
    )

    const track = container.value?.querySelector('.docs-toc__track')
    const links = Array.from(container.value?.querySelectorAll('a[href^="#"]') ?? [])
    const activeLink = links.find(link => link.getAttribute('href') === activeHash.value)
    if (track && activeLink) {
      markerTop.value = activeLink.getBoundingClientRect().top - track.getBoundingClientRect().top + 6
    } else {
      markerTop.value = 6
    }
  }

  function schedule() {
    if (frame) return
    frame = requestAnimationFrame(updateActive)
  }

  async function refresh() {
    await nextTick()
    headers.value = getHeaders(frontmatter.value.outline ?? theme.value.outline)
    activeHash.value = null
    markerTop.value = 6
    schedule()
  }

  onMounted(() => {
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    void refresh()
  })

  onContentUpdated(() => {
    void refresh()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    if (frame) cancelAnimationFrame(frame)
  })

  return {
    headers,
    activeHash,
    markerTop,
    refresh,
  }
}
