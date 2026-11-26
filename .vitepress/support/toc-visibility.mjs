/**
 * 目录可见性判断：只保留当前真正可见的标题。
 *
 * 平台面板、MDX tabs、手风琴都会把非活动内容留在 DOM 里（例如 hidden + inert），
 * 静态标题列表无法反映这些状态，因此 TOC 必须以渲染后的 DOM 为准，并在状态变化时
 * 重新过滤。这里保持纯函数，元素以鸭子类型传入，Node 测试可直接构造假节点。
 */

function readAttribute(element, name) {
  return typeof element?.getAttribute === 'function'
    ? element.getAttribute(name)
    : null
}

function hasAttribute(element, name) {
  return typeof element?.hasAttribute === 'function'
    ? element.hasAttribute(name)
    : false
}

function isHiddenElement(element) {
  if (!element)
    return false

  if (element.hidden === true)
    return true

  if (readAttribute(element, 'aria-hidden') === 'true')
    return true

  if (hasAttribute(element, 'inert'))
    return true

  const role = readAttribute(element, 'role')
  const state = readAttribute(element, 'data-state')

  if (role === 'tabpanel' && state === 'inactive')
    return true

  const tagName = String(element.tagName ?? '').toUpperCase()
  if ((role === 'region' || tagName === 'SECTION') && state === 'closed')
    return true

  return false
}

/**
 * @param element 待判断的标题元素
 * @param boundary 只检查到该祖先为止（含自身），用于忽略正文之外的隐藏状态：
 *   移动端打开抽屉时 `.site-shell` 会被设为 inert，若继续向上检查，
 *   抽屉里的“本页目录”会被误判成全部隐藏而渲染为空列表。
 */
export function isHiddenFromToc(element, { boundary } = {}) {
  for (let current = element; current; current = current.parentElement) {
    if (isHiddenElement(current))
      return true
    if (boundary && current === boundary)
      break
  }

  return false
}

/**
 * 过滤 getHeaders() 返回的标题树：命中 isHidden 的标题连同子树一起移除，
 * 可见父标题即使子标题被过滤也保留，原有顺序不变。
 */
export function filterHeaderTree(items, isHidden = item => isHiddenFromToc(item.element)) {
  if (!Array.isArray(items))
    return []

  const result = []

  for (const item of items) {
    if (isHidden(item))
      continue

    const next = { ...item }
    if (Array.isArray(item.children)) {
      const children = filterHeaderTree(item.children, isHidden)
      if (children.length)
        next.children = children
      else
        delete next.children
    }

    result.push(next)
  }

  return result
}
