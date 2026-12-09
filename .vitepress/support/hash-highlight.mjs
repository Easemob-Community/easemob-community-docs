/**
 * 跨页锚点跳转的落点提示：目标标题短暂闪烁一次。
 *
 * 只对「换页 + 带锚点」的导航生效，例如从更新日志点进组件文档的某个小节；
 * 站内目录（同页锚点）不闪，避免正常阅读时被打断。
 */

export const HASH_FLASH_CLASS = 'doc-hash-flash'
/** 与 styles/content.css 的动画时长保持一致；到点摘掉 class，保证下次还能重放。 */
export const HASH_FLASH_DURATION = 1400

/** 从路由 href 里解出锚点 id；没有锚点或解码失败时返回 null。 */
export function hashTargetId(href) {
  const source = String(href)
  const index = source.indexOf('#')
  if (index === -1)
    return null
  const raw = source.slice(index + 1)
  if (!raw)
    return null
  try {
    return decodeURIComponent(raw)
  }
  catch {
    return raw
  }
}

/** 只有跨页且带锚点的导航才需要闪烁。 */
export function shouldFlashHash(previousPath, nextPath, href) {
  return previousPath !== nextPath && hashTargetId(href) !== null
}
