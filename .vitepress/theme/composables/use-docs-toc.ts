import { nextTick, onBeforeUnmount, onMounted, shallowRef, ref } from 'vue'
import type { Ref } from 'vue'
import { getScrollOffset, onContentUpdated, useData } from 'vitepress'
import { getHeaders } from 'vitepress/dist/client/theme-default/composables/outline.js'
import type { MenuItem } from 'vitepress/dist/client/theme-default/composables/outline.js'
import { resolveActiveTocHash } from '../docs-toc'
import { filterHeaderTree, isHiddenFromToc } from '../../support/toc-visibility.mjs'

/**
 * 目录状态。
 *
 * 标题列表以渲染后的 DOM 为准（VitePress 的 getHeaders 只读 .VPDoc 内的标题），
 * 再按可见性过滤掉平台面板、tabs、手风琴里的非活动内容。平台切换只改 hidden /
 * inert / data-state，不会重新挂载页面，因此必须监听这些属性并在下一帧重算，
 * 否则目录会停留在上一个平台的标题集合。
 */
export function useDocsToc(container: Ref<HTMLElement | undefined>) {
  const { frontmatter, theme } = useData()
  const headers = shallowRef<MenuItem[]>([])
  const activeHash = ref<string | null>(null)
  const markerTop = ref(6)
  let frame = 0
  let refreshFrame = 0
  let observer: MutationObserver | undefined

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
    }
    else {
      markerTop.value = 6
    }
  }

  function schedule() {
    if (frame)
      return
    frame = requestAnimationFrame(updateActive)
  }

  function collectHeaders(): MenuItem[] {
    // 只按正文内部的隐藏状态过滤：抽屉打开时 .site-shell 会变成 inert，
    // 若把正文之外的祖先也算进来，抽屉里的目录会全部被判为隐藏。
    const boundary = document.querySelector('#doc-content') ?? document.querySelector('.VPDoc')
    return filterHeaderTree(
      getHeaders(frontmatter.value.outline ?? theme.value.outline),
      item => isHiddenFromToc(item.element, { boundary }),
    )
  }

  async function refresh() {
    await nextTick()
    headers.value = collectHeaders()
    activeHash.value = null
    markerTop.value = 6
    schedule()
  }

  function observeContent() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined')
      return

    const root = document.querySelector('#doc-content') ?? document.querySelector('.VPDoc')
    if (!root)
      return

    observer = new MutationObserver(() => {
      if (refreshFrame)
        return
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0
        headers.value = collectHeaders()
        schedule()
      })
    })

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'aria-hidden', 'inert', 'data-state'],
    })
  }

  onMounted(() => {
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    observeContent()
    void refresh()
  })

  onContentUpdated(() => {
    void refresh()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    observer?.disconnect()
    observer = undefined
    if (frame)
      cancelAnimationFrame(frame)
    if (refreshFrame)
      cancelAnimationFrame(refreshFrame)
  })

  return {
    headers,
    activeHash,
    markerTop,
    refresh,
  }
}
