/**
 * Markdown-it 表格包装插件
 *
 * 所有 Markdown 表格由 VitePress 渲染为原生 <table>。宽表需要横向滚动，
 * 但把 table 自身改成 block 滚动容器会破坏表格语义与列宽计算，因此统一在
 * 表格外层追加一个可聚焦的滚动区域：
 * - tabindex="0"：键盘用户可聚焦后用方向键横向滚动
 * - role="region" + aria-label：让屏幕阅读器把它识别为可滚动区域
 *
 * 插件只扩展 renderer 的 table_open / table_close，不转义、不重建任何单元格；
 * VitePress 默认给 <table> 添加的 tabindex 会被移除，避免产生第二个 tab 停靠点。
 */

const WRAPPER_OPEN = '<div class="doc-table-wrapper" tabindex="0" role="region" aria-label="数据表格，可横向滚动">'

const PLUGIN_FLAG = Symbol.for('easemob.docs.accessibleTables')

/**
 * @param {import('markdown-it')} md
 * @returns {import('markdown-it')}
 */
export function withAccessibleTables(md) {
  if (md[PLUGIN_FLAG])
    return md
  Object.defineProperty(md, PLUGIN_FLAG, { value: true })

  const renderer = md.renderer
  const defaultOpen = renderer.rules.table_open
  const defaultClose = renderer.rules.table_close

  renderer.rules.table_open = (tokens, idx, options, env, self) => {
    // VitePress 默认输出 <table tabindex="0">；滚动焦点交给 wrapper，表格本身不再可聚焦
    const token = tokens[idx]
    if (Array.isArray(token.attrs)) {
      const index = token.attrs.findIndex(([name]) => name === 'tabindex')
      if (index >= 0)
        token.attrs.splice(index, 1)
    }

    const table = defaultOpen
      ? defaultOpen(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
    // VitePress 的默认规则把 tabindex 写死在字符串里，这里只移除这一个冗余属性
    return `${WRAPPER_OPEN}${table.replace(/<table([^>]*?)\stabindex="0"/, '<table$1')}`
  }

  renderer.rules.table_close = (tokens, idx, options, env, self) => {
    const table = defaultClose
      ? defaultClose(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
    return `${table}</div>`
  }

  return md
}

export default withAccessibleTables
