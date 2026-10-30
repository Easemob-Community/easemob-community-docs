import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const filename = '.vitepress/theme/components/DocsApiIndex.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function renderIndex(apiCategories) {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'docs-api-index',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const app = Vue.createSSRApp({ render: new Function('Vue', code)(Vue) })
  app.config.globalProperties.$frontmatter = { apiCategories }
  app.component('AppIcon', {
    props: ['name'],
    render: props => Vue.h('span', { 'aria-hidden': 'true', 'data-icon': props.name }),
  })
  return renderToString(app)
}

test('API index renders every frontmatter category as a semantic navigation link', async () => {
  const html = await renderIndex([
    { text: 'Components', description: '组件契约与示例', link: '/api/components', icon: 'component' },
    { text: 'Composables', description: '组合式函数参考', link: '/api/composables/', icon: 'code' },
  ])

  assert.match(html, /<nav[^>]*aria-label="API 分类"/)
  assert.match(html, /href="\/api\/components"[^>]*>[\s\S]*Components[\s\S]*组件契约与示例/)
  assert.match(html, /href="\/api\/composables\/"[^>]*>[\s\S]*Composables[\s\S]*组合式函数参考/)
  assert.equal(html.match(/data-icon=/g)?.length, 2)
})

test('API index declares its AppIcon dependency instead of relying on global registration', () => {
  const descriptor = readDescriptor()

  assert.match(descriptor.scriptSetup?.content ?? '', /import AppIcon from '\.\/AppIcon\.vue'/)
})

test('API index styles preserve responsive grids, touch targets and visible focus without transform motion', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'docs-api-index',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /display:\s*grid/)
  assert.match(code, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
  assert.match(code, /min-height:\s*44px/)
  assert.match(code, /:focus-visible/)
  assert.match(code, /var\(--doc-/)
  assert.doesNotMatch(code, /transform\s*:/)
})
