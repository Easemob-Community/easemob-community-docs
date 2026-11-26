/**
 * VitePress 的代码组由「radio + 服务端 active 块」组成，切换依赖官方在 window 上
 * 的 click 监听，不存在可复用的公开 API。这里只提供两个纯函数：
 * - 用 label 集合做同页代码组的身份，顺序不同即视为不同组；
 * - 在另一组里找到同名 label 的序号，用于同步选中项。
 */
export function codeGroupKey(labels) {
  if (!Array.isArray(labels))
    return ''

  return labels.join('\u001f')
}

export function pickSyncedIndex(labels, target) {
  if (!Array.isArray(labels))
    return -1

  return labels.indexOf(target)
}
