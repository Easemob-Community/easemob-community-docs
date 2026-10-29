import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const filename = '.vitepress/theme/components/DocsBreadcrumb.vue'

async function renderBreadcrumb(breadcrumbs) {
  const fileUrl = new URL(`../${filename}`, import.meta.url)
  const { descriptor, errors: parseErrors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(parseErrors, [])
  const { code, errors } = compileTemplate({
    id: 'docs-breadcrumb',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({ setup: () => ({ breadcrumbs }), render })
  return renderToString(app)
}

test('breadcrumb renders linked product context and the current page semantically', async () => {
  const html = await renderBreadcrumb([
    { label: '单群聊 UIKit', link: '/vue/' },
    { label: '组件', link: '/components/button' },
    { label: 'Button 按钮' },
  ])

  assert.match(html, /<nav[^>]*aria-label="面包屑"/)
  assert.match(html, /<ol>/)
  assert.match(html, /href="\/components\/button"/)
  assert.match(html, /<span[^>]*aria-current="page"[^>]*>Button 按钮<\/span>/)
})

test('breadcrumb stays out of pages without a documentation section', async () => {
  assert.doesNotMatch(await renderBreadcrumb([]), /<nav|aria-label="面包屑"/)
})
