import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const root = new URL('../', import.meta.url)
const filename = '.vitepress/theme/components/DocsSectionNav.vue'

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

function readDescriptor() {
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function renderSectionNav(sections, currentSection, variant = 'desktop') {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'docs-section-nav',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])
  const app = Vue.createSSRApp({
    setup: () => ({ sections, currentSection, variant }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('AppIcon', { props: ['name'], render: () => Vue.h('span', { 'aria-hidden': 'true' }) })
  return renderToString(app)
}

const sections = [
  { label: '指南', link: '/guide/quickstart', icon: 'book' },
  { label: '组件', link: '/components/button', icon: 'component' },
]

test('section nav uses named navigation, decorative icons and aria-current', async () => {
  const html = await renderSectionNav(sections, sections[1])

  assert.match(html, /<nav[^>]*aria-label="文档分类"/)
  assert.match(html, /href="\/guide\/quickstart"/)
  assert.match(html, /href="\/components\/button"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/components\/button"/)
  assert.match(html, /docs-section-nav--desktop/)
  assert.doesNotMatch(html, /role="tab"/)
})

test('section nav is omitted without categories and supports the mobile variant', async () => {
  assert.doesNotMatch(await renderSectionNav([], undefined, 'mobile'), /<nav/)
  assert.match(await renderSectionNav(sections, sections[0], 'mobile'), /docs-section-nav--mobile/)
})

test('section nav styles cover desktop overflow, mobile targets and focus', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'docs-section-nav',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /overflow-x:\s*auto/)
  assert.match(code, /:focus-visible/)
  assert.match(code, /@media\s*\(max-width:\s*1023px\)[\s\S]*min-block-size:\s*44px/)
  assert.match(code, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})

test('site tokens reserve the Nuxt global and category row heights', () => {
  const tokens = read('.vitepress/theme/styles/tokens.css')
  const layout = read('.vitepress/theme/Layout.vue')

  assert.match(tokens, /--docs-header-height:\s*64px/)
  assert.match(tokens, /--docs-category-height:\s*48px/)
  assert.match(layout, /site-shell--with-categories/)
  assert.match(layout, /var\(--docs-header-height\) \+ var\(--docs-category-height\)/)
})

test('site header exposes desktop and mobile category entries only when categories exist', async () => {
  const filename = '.vitepress/theme/components/navigation/SiteHeader.vue'
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const compiled = compileTemplate({
    id: 'docs-section-layout',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(compiled.errors, [])

  async function renderHeader(hasCategories) {
    const app = Vue.createSSRApp({
      setup: () => ({
        open: true,
        globalNav: [],
        categories: hasCategories ? [{ label: '指南' }] : [],
        isCommunityHome: false,
        logo: '/logo-light.png',
        site: { title: '环信开发者社区文档站' },
        toggleMenu() {},
        closeMenu() {},
      }),
      render: new Function('Vue', compiled.code)(Vue),
    })
    app.component('DocsSectionNav', {
      props: ['variant'],
      render: props => Vue.h('nav', { 'data-section-nav': props.variant }),
    })
    for (const name of ['UiKitDocsSwitcher', 'DocsRepoLinks', 'SiteHeaderNav', 'VPNavBarSearch', 'SiteColorModeButton', 'SiteHeaderToggle', 'AppTooltip']) {
      app.component(name, { render: () => Vue.h('div') })
    }
    return renderToString(app)
  }

  const docs = await renderHeader(true)
  assert.match(docs, /data-section-nav="desktop"/)
  assert.match(docs, /data-section-nav="mobile"/)
  assert.doesNotMatch(await renderHeader(false), /data-section-nav/)
})
