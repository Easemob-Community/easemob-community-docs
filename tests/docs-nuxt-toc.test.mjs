import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const root = new URL('../', import.meta.url)

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

async function loadTocMath() {
  const filename = '.vitepress/theme/docs-toc.ts'
  const { outputText } = ts.transpileModule(read(filename), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

async function compile(filename, id) {
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const compiled = compileTemplate({
    id,
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(compiled.errors, [])
  return compiled.code
}

test('toc activity handles empty pages, page top and the double-header offset', async () => {
  const { resolveActiveTocHash } = await loadTocMath()
  const headings = [{ link: '#one', top: 400 }, { link: '#two', top: 900 }]
  assert.equal(resolveActiveTocHash([], 0, 800, 4000, 112), null)
  assert.equal(resolveActiveTocHash(headings, 0, 800, 4000, 112), null)
  assert.equal(resolveActiveTocHash(headings, 200, 800, 4000, 112), null)
  assert.equal(resolveActiveTocHash(headings, 290, 800, 4000, 112), '#one')
  assert.equal(resolveActiveTocHash(headings, 790, 800, 4000, 112), '#two')
})

test('toc activity defaults to the VitePress router scroll offset', async () => {
  const { resolveActiveTocHash } = await loadTocMath()
  assert.equal(resolveActiveTocHash([
    { link: '#install', top: 400 },
    { link: '#later', top: 900 },
  ], 266, 800, 4000), '#install')
})

test('toc activity selects the final heading at page bottom', async () => {
  const { resolveActiveTocHash } = await loadTocMath()
  const headings = [{ link: '#one', top: 400 }, { link: '#two', top: 900 }]
  assert.equal(resolveActiveTocHash(headings, 3200, 800, 4000, 112), '#two')
})

test('toc items render H2 and H3 branches with an accessible current location', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsTocItem.vue'
  const code = await compile(filename, 'docs-toc-item')
  const headers = [{
    title: '服务端渲染',
    link: '#ssr',
    children: [{ title: '服务器引擎与更多细节', link: '#engine', children: [] }],
  }]
  const app = Vue.createSSRApp({
    setup: () => ({ headers, activeHash: '#engine', root: true, emit() {} }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('DocsTocItem', {
    props: ['headers', 'activeHash'],
    render: props => Vue.h('ul', { class: 'docs-toc__list--nested' }, props.headers.map(item => Vue.h('li', [
      Vue.h('a', { href: item.link, title: item.title, 'aria-current': 'location' }, item.title),
    ]))),
  })
  const html = await renderToString(app)
  assert.match(html, /href="#ssr"[^>]*title="服务端渲染"/)
  assert.match(html, /docs-toc__list--nested[\s\S]*href="#engine"[^>]*aria-current="location"/)
  assert.match(html, /title="服务器引擎与更多细节"/)
})

test('toc shares its tree and product resources in desktop and drawer forms', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsToc.vue'
  const code = await compile(filename, 'docs-toc')
  const app = Vue.createSSRApp({
    setup: () => ({
      drawer: true,
      headers: [{ title: '标题', link: '#heading', children: [] }],
      activeHash: '#heading',
      markerTop: 24,
      title: '本页目录',
      titleId: 'docs-toc-title',
      onNavigate() {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('DocsTocItem', { render: () => Vue.h('div', { 'data-toc-tree': '' }) })
  app.component('DocsRepoLinks', { render: () => Vue.h('div', { 'data-repo-links': '' }) })
  const html = await renderToString(app)
  assert.match(html, /aria-labelledby="docs-toc-title"/)
  assert.match(html, /id="docs-toc-title" class="docs-toc__title ignore-header"[^>]*>本页目录</)
  assert.match(html, /data-toc-tree/)
  assert.match(html, /data-repo-links/)
  assert.match(html, /href="\/"[^>]*>社区首页</)
  assert.match(html, /docs-toc--drawer/)
})

test('docs layout mounts the custom toc in its aside region', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsLayout.vue'
  const code = await compile(filename, 'docs-layout-toc')
  const app = Vue.createSSRApp({
    setup: () => ({ hasSidebar: false, hasAside: true, pageName: 'guide', theme: {} }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('DocsSidebar', { render: () => Vue.h('div') })
  app.component('DocsToc', { render: () => Vue.h('nav', { 'data-custom-toc': '' }) })
  app.component('DocsLocalNav', { render: () => Vue.h('div') })
  app.component('Content', { render: () => Vue.h('div') })
  app.component('VPDocFooter', { render: () => Vue.h('div') })
  const html = await renderToString(app)
  assert.match(html, /data-custom-toc/)
  assert.doesNotMatch(html, /VPDocAsideOutline/)
})

test('toc styles provide a circuit track, moving marker and mobile drawer fallback', () => {
  const css = read('.vitepress/theme/styles/navigation-toc.css')
  assert.match(css, /docs-toc__track[\s\S]*border-left:/)
  assert.match(css, /docs-toc__list--nested[\s\S]*border-bottom:/)
  assert.match(css, /docs-toc__marker[\s\S]*position:\s*absolute/)
  assert.match(css, /position:\s*sticky/)
  assert.match(css, /text-overflow:\s*ellipsis/)
  assert.match(css, /border-top:\s*1px dashed/)
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})

test('outline reaches generated API config items (H4)', () => {
  const config = read('.vitepress/config.ts')
  assert.match(config, /level: \[2, 4\]/)
})

test('toc reads the drawer prop through props so navigate reaches the drawer', () => {
  const source = read('.vitepress/theme/components/navigation/DocsToc.vue')

  assert.match(source, /const props = withDefaults\(defineProps/)
  assert.match(source, /if \(!props\.drawer\)/)
  assert.doesNotMatch(source, /if \(!drawer\)/)
})
