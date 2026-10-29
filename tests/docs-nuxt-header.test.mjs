import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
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
  return { descriptor, code: compiled.code }
}

test('global navigation renders real links, active routes and accessible disclosure groups', async () => {
  const filename = '.vitepress/theme/components/navigation/SiteHeaderNav.vue'
  const { code } = await compile(filename, 'site-header-nav')
  const items = [
    { text: '指南', link: '/guide/quickstart' },
    { text: '资源', items: [{ text: '社区', link: '/community' }] },
  ]
  const app = Vue.createSSRApp({
    setup: () => ({
      items,
      variant: 'desktop',
      openIndex: 1,
      isItemActive: item => item.text === '指南',
      toggleGroup() {},
      setGroupOpen() {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  const html = await renderToString(app)
  assert.match(html, /href="\/guide\/quickstart"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/guide\/quickstart"/)
  assert.match(html, /<button[^>]*aria-expanded="true"[^>]*aria-controls="desktop-nav-group-1"/)
  assert.match(html, /id="desktop-nav-group-1"[\s\S]*href="\/community"/)
  assert.match(html, /site-header-nav--desktop/)
})

test('site header composes left, center and right regions with mobile categories', async () => {
  const filename = '.vitepress/theme/components/navigation/SiteHeader.vue'
  const { code } = await compile(filename, 'site-header')
  const app = Vue.createSSRApp({
    setup: () => ({
      open: true,
      globalNav: [],
      categories: [{ label: '指南' }],
      logo: '/logo-light.png',
      site: { title: '环信开发者社区文档站' },
      toggleMenu() {},
      closeMenu() {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('UiKitDocsSwitcher', { render: () => Vue.h('div', { 'data-product': '' }) })
  app.component('SiteHeaderNav', {
    setup: (_, { slots }) => () => Vue.h('nav', { 'data-global-nav': '' }, slots['after-leading']?.()),
  })
  app.component('VPNavBarSearch', { render: () => Vue.h('div', { 'data-search': '' }) })
  app.component('SiteColorModeButton', { render: () => Vue.h('button', { 'data-color-mode': '' }) })
  app.component('DocsRepoLinks', { render: () => Vue.h('div', { 'data-repo': '' }) })
  app.component('SiteHeaderToggle', { render: () => Vue.h('button', { 'data-menu-toggle': '' }) })
  app.component('AppTooltip', { template: '<span><slot /></span>' })
  app.component('DocsSectionNav', {
    props: ['variant'],
    render: props => Vue.h('nav', { 'data-category': props.variant }),
  })
  const html = await renderToString(app)
  for (const marker of ['data-product', 'data-global-nav', 'data-search', 'data-color-mode', 'data-repo', 'data-menu-toggle']) {
    assert.match(html, new RegExp(marker))
  }
  assert.match(html, /data-category="desktop"/)
  assert.match(html, /data-category="mobile"/)
  assert.ok(html.indexOf('site-header__left') < html.indexOf('site-header__center'))
  assert.ok(html.indexOf('site-header__center') < html.indexOf('site-header__right'))
})

test('header styles pin Nuxt heights and responsive breakpoints', async () => {
  const filename = '.vitepress/theme/components/navigation/SiteHeader.vue'
  const { descriptor } = await compile(filename, 'site-header-style')
  const { code, errors } = compileStyle({
    id: 'site-header-style',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })
  assert.deepEqual(errors, [])
  assert.match(code, /position:\s*fixed/)
  assert.match(code, /height:\s*var\(--docs-header-height\)/)
  assert.match(code, /grid-template-columns:\s*auto\s+minmax\(0,\s*1fr\)\s+auto/)
  assert.match(code, /@media\s*\(max-width:\s*1023px\)/)
  assert.match(code, /@media\s*\(max-width:\s*639px\)/)
  const tokens = read('.vitepress/theme/styles/tokens.css')
  assert.match(tokens, /--docs-header-height:\s*64px/)
  assert.match(tokens, /--docs-category-height:\s*48px/)
})

test('mobile toggle uses the Nuxt three-line spring animation and accessible name', async () => {
  const filename = '.vitepress/theme/components/navigation/SiteHeaderToggle.vue'
  const { code } = await compile(filename, 'site-header-toggle')
  const app = Vue.createSSRApp({
    setup: () => ({
      open: true,
      state: 'close',
      variants: {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('motion.line', { render: () => Vue.h('line') })
  const html = await renderToString(app)
  assert.match(html, /aria-label="关闭菜单"/)
  assert.equal(html.match(/<line/g)?.length, 3)
  const source = read(filename)
  assert.match(source, /rotate:\s*custom === 1 \? 45 : custom === 3 \? -45 : 0/)
  assert.match(source, /y:\s*custom === 1 \? 6 : custom === 3 \? -6 : 0/)
  assert.match(source, /stiffness:\s*260/)
  assert.match(source, /damping:\s*20/)
})

test('tooltip exposes shortcut hints without adding a second focus target', async () => {
  const filename = '.vitepress/theme/components/navigation/AppTooltip.vue'
  const { code } = await compile(filename, 'app-tooltip')
  const app = Vue.createSSRApp({
    setup: () => ({ text: '搜索文档', kbds: ['meta', 'K'], tooltipId: 'test-tooltip' }),
    render: new Function('Vue', code)(Vue),
  })
  const html = await renderToString(app)
  assert.match(html, /role="tooltip"/)
  assert.match(html, /搜索文档/)
  assert.match(html, /<kbd[^>]*>meta<\/kbd>[\s\S]*<kbd[^>]*>K<\/kbd>/)
  assert.equal(html.match(/<button/g)?.length ?? 0, 0)
})
