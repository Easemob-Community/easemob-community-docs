import assert from 'node:assert/strict'
import test from 'node:test'
import { createMarkdownRenderer } from 'vitepress'
import { withAccessibleTables } from '../.vitepress/support/table-wrapper.mjs'

const tableMarkdown = [
  '| 属性 | 类型 | 说明 |',
  '| --- | --- | --- |',
  '| config | `ChatConfig` | 聊天容器完整配置（输入框 / 消息列表） |',
  '| style | `Record<string, string>` | 自定义根元素 style |',
].join('\n')

test('withAccessibleTables wraps a markdown table in a keyboard reachable scroll region', async () => {
  const md = await createMarkdownRenderer(process.cwd(), {})
  withAccessibleTables(md)

  const html = md.render(tableMarkdown)

  assert.equal(
    html.match(/class="doc-table-wrapper"/g)?.length,
    1,
    'exactly one table wrapper should be rendered',
  )
  assert.match(
    html,
    /<div class="doc-table-wrapper" tabindex="0" role="region" aria-label="数据表格，可横向滚动">/,
    'wrapper should be focusable and labelled for assistive technology',
  )

  // 原生语义必须保留，不能把表格重建成 div
  assert.match(html, /<table>/)
  assert.match(html, /<thead>/)
  assert.match(html, /<tbody>/)
  assert.match(html, /<th[^>]*>属性<\/th>/)
  assert.match(html, /<td[^>]*>config<\/td>/)
  assert.match(html, /<code>ChatConfig<\/code>/)
  assert.match(html, /<code>Record&lt;string, string&gt;<\/code>/)
  assert.match(html, /聊天容器完整配置（输入框 \/ 消息列表）/)

  // wrapper 已经是滚动焦点目标，table 不应再产生第二个 tab 停靠点
  assert.doesNotMatch(html, /<table[^>]*tabindex=/)

  // 插件重复注册时不应产生双层 wrapper
  withAccessibleTables(md)
  const twice = md.render(tableMarkdown)
  assert.equal(twice.match(/class="doc-table-wrapper"/g)?.length, 1)
})

test('withAccessibleTables leaves non-table markdown untouched', async () => {
  const md = await createMarkdownRenderer(process.cwd(), {})
  withAccessibleTables(md)

  const html = md.render('## 标题\n\n普通段落 `inline`。')

  assert.match(html, /<h2[^>]*>标题/)
  assert.match(html, /<code>inline<\/code>/)
  assert.doesNotMatch(html, /doc-table-wrapper/)
})
