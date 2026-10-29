import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const filename = '.vitepress/theme/components/DocsHeroInfo.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function renderHero(props) {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'docs-hero-info',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({
    setup: () => ({ name: undefined, text: undefined, tagline: undefined, version: '', ...props }),
    render,
  })
  return renderToString(app)
}

test('hero version renders as a small badge inside the product name', async () => {
  const html = await renderHero({
    name: 'Easemob UIKit',
    text: 'Vue 3 即时通讯 UI 组件库',
    tagline: '组件库简介',
    version: 'v3.11.0',
  })

  assert.match(html, /<span class="name clip"[^>]*>.*?<small[^>]*class="uikit-hero-version doc-badge"[^>]*>v3\.11\.0<\/small>.*?<\/span>/s)
  assert.equal(html.match(/uikit-hero-version/g).length, 1)
  assert.doesNotMatch(html, /<p[^>]*uikit-hero-version/)
})

test('hero version badge is absent when no version is provided', async () => {
  const html = await renderHero({ name: '环信开发者社区文档站', version: '' })

  assert.doesNotMatch(html, /uikit-hero-version|doc-badge/)
})

test('hero version styles stay superscript and readable inside the gradient title', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'docs-hero-info',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /\.heading[^,{]*\{[^}]*display:\s*flex[^}]*flex-direction:\s*column/s)
  assert.match(code, /background-clip:\s*text/)
  assert.match(code, /@media\s*\(min-width:\s*960px\)[\s\S]*font-size:\s*56px/)
  assert.match(code, /vertical-align:\s*super/)
  assert.match(code, /-webkit-text-fill-color:\s*var\(--doc-nav-active-text\)/)
  assert.match(code, /white-space:\s*nowrap/)
  assert.doesNotMatch(code, /position:\s*absolute/)
})
