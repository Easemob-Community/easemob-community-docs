/**
 * Mermaid 解析失败时会把错误 SVG 留在 `body > div#dmermaid-*` 临时容器里，
 * 成功渲染才会移除；失败后这个节点会一直留在 body 末尾。
 *
 * VitePress 是 SPA，切页只替换文章内容，不会清掉 body 上的残留节点，于是
 * 错误图会“跟着”用户出现在下一个页面左下角。这里在每次路由切换后清理
 * 该前缀的顶层临时容器；只动 Mermaid 自己的临时节点，不碰正文。
 */
export function removeStaleMermaidNodes(doc) {
  const target = doc ?? (typeof document === 'undefined' ? undefined : document)
  if (!target || typeof target.querySelectorAll !== 'function')
    return 0

  const nodes = Array.from(target.querySelectorAll('body > div[id^="dmermaid-"]'))
  for (const node of nodes) {
    if (typeof node.remove === 'function')
      node.remove()
  }

  return nodes.length
}
