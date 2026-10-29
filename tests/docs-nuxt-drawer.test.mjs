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

async function loadDrawerState() {
  const filename = '.vitepress/theme/docs-drawer.ts'
  const { outputText } = ts.transpileModule(read(filename), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

test('overlapping drawers keep the page locked until the last one closes', async () => {
  const { applyDrawerPageState } = await loadDrawerState()
  const shell = { inert: false }
  const body = { style: { overflow: '' } }
  applyDrawerPageState(2, shell, body)
  assert.equal(shell.inert, true)
  assert.equal(body.style.overflow, 'hidden')
  applyDrawerPageState(1, shell, body)
  assert.equal(shell.inert, true)
  assert.equal(body.style.overflow, 'hidden')
  applyDrawerPageState(0, shell, body)
  assert.equal(shell.inert, false)
  assert.equal(body.style.overflow, '')
})

test('close requests finish even when the opening animation has not settled', async () => {
  const { shouldFinishDrawerClose } = await loadDrawerState()
  assert.equal(shouldFinishDrawerClose('opening', 0, 0.01, false), true)
  assert.equal(shouldFinishDrawerClose('opening', 0, 0.01, true), false)
  assert.equal(shouldFinishDrawerClose('open', 0, 0.01, true), true)
  assert.equal(shouldFinishDrawerClose('closing', 0, 0.01, true), true)
})

test('drawer renders a named modal sheet on the requested side', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsDrawer.vue'
  const code = await compile(filename, 'docs-drawer')
  const app = Vue.createSSRApp({
    setup: () => ({ open: true, rendered: true, side: 'right', title: '本页目录', inBrowser: false }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('Teleport', { template: '<div><slot /></div>' })
  const html = await renderToString(app)
  assert.match(html, /popover="manual"/)
  assert.match(html, /role="dialog"[^>]*aria-modal="true"[^>]*aria-label="本页目录"/)
  assert.match(html, /docs-drawer--right/)
  assert.match(html, /tabindex="-1"/)
  assert.match(html, /docs-drawer__title ignore-header[^>]*>本页目录</)
})

test('local nav exposes independent menu and toc controls only when content exists', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsLocalNav.vue'
  const code = await compile(filename, 'docs-local-nav')
  async function render(hasToc) {
    const app = Vue.createSSRApp({
      setup: () => ({
        menuOpen: false,
        tocOpen: false,
        hasSidebar: true,
        hasToc,
        currentSection: { label: '指南' },
        openMenu() {},
        openToc() {},
        closeMenu() {},
        closeToc() {},
        onTocClosed() {},
      }),
      render: new Function('Vue', code)(Vue),
    })
    app.component('DocsDrawer', {
      props: ['side', 'title'],
      setup: (props, { slots }) => () => Vue.h('div', { 'data-drawer': props.side, 'data-title': props.title }, slots.default?.()),
    })
    app.component('DocsSidebar', { render: () => Vue.h('div', { 'data-mobile-sidebar': '' }) })
    app.component('DocsToc', { render: () => Vue.h('div', { 'data-mobile-toc': '' }) })
    return renderToString(app)
  }

  const html = await render(true)
  assert.match(html, /aria-label="打开文档导航"[^>]*aria-controls="docs-menu-drawer"[^>]*aria-expanded="false"/)
  assert.match(html, /aria-label="打开本页目录"[^>]*aria-controls="docs-toc-drawer"[^>]*aria-expanded="false"/)
  assert.match(html, /data-drawer="left"[^>]*data-title="指南"/)
  assert.match(html, /data-drawer="right"[^>]*data-title="本页目录"/)
  assert.match(html, /data-mobile-sidebar/)
  assert.match(html, /data-mobile-toc/)
  assert.doesNotMatch(await render(false), /aria-label="打开本页目录"/)
})

test('drawer and local nav styles match Nuxt inset, sticky and reduced-motion behavior', () => {
  const css = read('.vitepress/theme/styles/navigation-drawer.css')
  assert.match(css, /66\.6667vw/)
  assert.match(css, /12px/)
  assert.match(css, /100svh/)
  assert.match(css, /scroll-snap-type:\s*x mandatory/)
  assert.match(css, /position:\s*sticky[\s\S]*top:\s*var\(--docs-header-height\)/)
  assert.match(css, /border-bottom:\s*1px dashed/)
  assert.match(css, /backdrop-filter:\s*blur/)
  assert.match(css, /@media\s*\(max-width:\s*1023px\)/)
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})
