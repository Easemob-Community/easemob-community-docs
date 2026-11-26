import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  PLATFORM_EVENT,
  PLATFORM_STORAGE_KEY,
  normalizePlatform,
} from '../../support/platforms.mjs'
import {
  buildPlatformHref,
  readPlatformQuery,
  readStoredPlatform,
  resolvePlatform,
  writeStoredPlatform,
} from '../../support/platform-preference.mjs'

/**
 * 平台偏好的浏览器侧薄封装：
 * - 决策全部来自 support/platform-preference.mjs 的纯函数；
 * - SSR 阶段不触碰 window，保证首屏 HTML 与 hydration 稳定；
 * - 首次挂载时应用 URL / localStorage，用户切换时写回偏好并同步查询参数；
 * - 通过自定义事件与 storage 事件让同页多个实例、跨标签页保持一致。
 */

function getWindow() {
  return typeof window === 'undefined' ? undefined : window
}

function safeStorage(win) {
  try {
    return win?.localStorage
  }
  catch {
    return undefined
  }
}

export function usePlatformTabs({
  available,
  fallback,
  persist,
  syncQuery,
}) {
  const initial = resolvePlatform({ available: available(), fallback: fallback() })
  const platform = ref(initial ?? '')

  function replaceQuery(win, key) {
    try {
      const href = `${win.location.pathname}${win.location.search}${win.location.hash}`
      const nextHref = buildPlatformHref(href, key, available())
      if (nextHref !== href)
        win.history.replaceState(win.history.state ?? null, '', nextHref)
    }
    catch {
      // 地址同步失败不影响切换本身。
    }
  }

  function applyExternal(value) {
    const key = normalizePlatform(value)
    if (!key || key === platform.value)
      return
    if (!available().includes(key))
      return
    platform.value = key
  }

  function setPlatform(next, source = 'user') {
    const key = normalizePlatform(next)
    if (!key || !available().includes(key) || key === platform.value)
      return

    platform.value = key
    if (source !== 'user' && source !== 'hash')
      return

    const win = getWindow()
    if (!win)
      return

    if (source === 'hash') {
      if (syncQuery())
        replaceQuery(win, key)
      return
    }

    if (persist())
      writeStoredPlatform(safeStorage(win), key)
    if (syncQuery())
      replaceQuery(win, key)

    try {
      win.dispatchEvent(new CustomEvent(PLATFORM_EVENT, { detail: key }))
    }
    catch {
      // 旧环境没有 CustomEvent 时退化为仅本地生效。
    }
  }

  function headerOffset() {
    if (typeof document === 'undefined')
      return 0

    const header = document.querySelector('.site-header')
    const sectionNav = document.querySelector('.docs-section-nav')
    const headerBottom = header ? header.getBoundingClientRect().bottom : 0
    const navBottom = sectionNav ? sectionNav.getBoundingClientRect().bottom : 0

    return Math.max(0, headerBottom, navBottom) + 12
  }

  function currentHashId() {
    if (typeof window === 'undefined')
      return ''

    try {
      return decodeURIComponent(window.location.hash.slice(1))
    }
    catch {
      return ''
    }
  }

  function scrollToHashTarget(id, attempt = 0) {
    if (typeof document === 'undefined')
      return

    // 延后收敛期间用户可能已经离开该锚点，避免把新页面滚走。
    if (currentHashId() !== id)
      return

    const target = document.getElementById(id)
    if (!target)
      return

    // 面板刚切换时目标可能仍是 display:none，等它真正可见再滚，避免落到 0。
    if (target.getBoundingClientRect().height === 0 && attempt < 10) {
      requestAnimationFrame(() => scrollToHashTarget(id, attempt + 1))
      return
    }

    const top = window.scrollY + target.getBoundingClientRect().top - headerOffset()
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' })
  }

  // VitePress 在路由就绪后也会按 hash 滚动一次；当目标当时处于隐藏面板时它会滚到 0。
  // 这里在切换后分几个时间点收敛，最后一次晚于 VitePress 的平滑滚动。
  function settleHashScroll(id) {
    scrollToHashTarget(id)
    requestAnimationFrame(() => scrollToHashTarget(id))
    window.setTimeout(() => scrollToHashTarget(id), 150)
    window.setTimeout(() => scrollToHashTarget(id), 400)
  }

  async function revealHashTarget() {
    const win = getWindow()
    if (!win || typeof document === 'undefined')
      return

    const hash = win.location.hash
    if (!hash || hash.length < 2)
      return

    let id
    try {
      id = decodeURIComponent(hash.slice(1))
    }
    catch {
      return
    }

    const target = document.getElementById(id)
    if (!target)
      return

    const panel = target.closest?.('[data-platform-panel]')
    const key = panel?.getAttribute('data-platform-panel')
    if (!key || key === platform.value || !available().includes(key))
      return

    setPlatform(key, 'hash')
    await nextTick()
    settleHashScroll(id)
  }

  function onPlatformEvent(event) {
    applyExternal(event?.detail ?? readStoredPlatform(safeStorage(getWindow())))
  }

  function onStorageEvent(event) {
    if (event?.key !== PLATFORM_STORAGE_KEY)
      return
    applyExternal(event.newValue ?? readStoredPlatform(safeStorage(getWindow())))
  }

  function onHashChange() {
    void revealHashTarget()
  }

  onMounted(() => {
    const win = getWindow()
    if (!win)
      return

    const requested = readPlatformQuery(win.location?.search, available())
    const stored = readStoredPlatform(safeStorage(win))
    const resolved = resolvePlatform({
      available: available(),
      requested,
      stored,
      fallback: fallback(),
    })

    if (resolved && resolved !== platform.value)
      platform.value = resolved

    // 外部深链代表用户意图，写入偏好；页面自身回退不覆盖已存偏好。
    if (requested && persist())
      writeStoredPlatform(safeStorage(win), requested)

    try {
      win.addEventListener(PLATFORM_EVENT, onPlatformEvent)
      win.addEventListener('storage', onStorageEvent)
      win.addEventListener('hashchange', onHashChange)
    }
    catch {
      // 事件绑定失败时仍保留切换能力。
    }

    void revealHashTarget()
  })

  onBeforeUnmount(() => {
    const win = getWindow()
    if (!win)
      return

    try {
      win.removeEventListener(PLATFORM_EVENT, onPlatformEvent)
      win.removeEventListener('storage', onStorageEvent)
      win.removeEventListener('hashchange', onHashChange)
    }
    catch {
      // 忽略卸载阶段的异常。
    }
  })

  return { platform, setPlatform }
}
