/**
 * SSR 页面身份判据：检测「服务端返回的 HTML 与 location 目标页不一致」。
 *
 * 背景：站点部署在 OSS + CDN 上，目录 URL（如 /solutions/）的回源被兜底成
 * 根 index.html（首页 SSR DOM），而客户端路由按 location.pathname 拉取目标页
 * 数据。两者不一致时 Vue hydration 错乱，表现为正文空白、标题停留在首页。
 *
 * 每份 SSR HTML 都在 <link rel="modulepreload"> 里预载了本页的数据 chunk
 * （如 /assets/solutions_index.md.CL9ZsBVD.lean.js），它就是「这份 HTML 属于
 * 哪一页」的同步判据；与 location.pathname 推导出的 key 对比即可发现错配。
 */

/**
 * 由 location.pathname 推导页面 key（与 VitePress 数据 chunk 的下划线形式一致）。
 * 与 router.js 中 pathToFile 的归一化规则对应：/xxx/ → xxx/index.md，/xxx.html → xxx.md。
 * @param {string} pathname
 * @returns {string} 例如 'index.md'、'solutions_index.md'
 */
export function locationPageKey(pathname) {
  let page = pathname.replace(/^\//, '')
  if (!page || page.endsWith('/'))
    page += 'index.md'
  else if (page.endsWith('.html'))
    page = `${page.slice(0, -5)}.md`
  else
    page += '.md'
  return page.replace(/\//g, '_')
}

/**
 * 从 SSR HTML 的 modulepreload 链接提取本页数据 chunk 的页面 key。
 * @param {{ querySelectorAll(selector: string): ArrayLike<unknown> }} doc document 或等价物
 * @returns {string | null} 例如 'index.md'；无匹配链接时返回 null
 */
export function servedPageKey(doc) {
  const links = doc.querySelectorAll('link[rel="modulepreload"]')
  for (const link of links) {
    const href = link.getAttribute('href')
    if (typeof href !== 'string')
      continue
    const match = href.match(/\/assets\/(.+)\.md\.[A-Za-z0-9_-]+\.lean\.js$/)
    if (match)
      return `${match[1]}.md`
  }
  return null
}

/**
 * 由目录/无扩展名 URL 推导显式 .html 地址（SSR 错配时的重定向目标）。
 * .html 地址本身错配说明产物不存在，返回 null 以避免重定向死循环。
 * @param {string} pathname
 * @returns {string | null}
 */
export function htmlFallbackPath(pathname) {
  if (pathname.endsWith('.html'))
    return null
  return pathname.endsWith('/') ? `${pathname}index.html` : `${pathname}.html`
}
