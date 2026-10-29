import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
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

const items = [
  { text: 'Provider 全局配置', link: '/components/provider' },
  {
    text: '基础组件',
    items: [
      { text: 'Button 按钮', link: '/components/button' },
      { text: 'GitHub 仓库', link: 'https://github.com/Easemob-Community/example', target: '_blank', rel: 'noreferrer' },
    ],
  },
]

async function renderTree(collapsible) {
  const filename = '.vitepress/theme/components/navigation/DocsNavigationTree.vue'
  const code = await compile(filename, 'docs-navigation-tree')
  const app = Vue.createSSRApp({
    setup: () => ({
      items,
      collapsible,
      depth: 0,
      navId: 'test-tree',
      closedGroups: new Set(),
      isCollapsed: () => false,
      groupKey: item => item.text,
      toggleGroup() {},
      isActive: item => item.link === '/components/button',
      hasActive: item => item.text === '基础组件',
      getIcon: () => 'file',
      emit() {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('AppIcon', { render: () => Vue.h('svg', { 'aria-hidden': 'true' }) })
  app.component('DocsNavigationTree', {
    props: ['depth', 'items', 'collapsible'],
    render: props => Vue.h('div', { 'data-child-tree': props.depth, 'data-pages': props.items.length },
      props.items.map(item => Vue.h('a', {
        href: item.link,
        target: item.target,
        rel: item.rel,
        'aria-current': item.link === '/components/button' ? 'page' : undefined,
      }, item.text))),
  })
  return renderToString(app)
}

test('desktop tree keeps groups open without carets and marks only the current page', async () => {
  const html = await renderTree(false)
  assert.match(html, /href="\/components\/provider"/)
  assert.match(html, /href="\/components\/button"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/components\/button"/)
  assert.equal(html.match(/aria-current="page"/g)?.length, 1)
  assert.match(html, /has-active/)
  assert.match(html, /data-child-tree="1"/)
  assert.doesNotMatch(html, /aria-expanded/)
  assert.match(html, /aria-hidden="true"/)
})

test('mobile tree exposes default-open groups and real external links', async () => {
  const html = await renderTree(true)
  assert.match(html, /<button[^>]*aria-expanded="true"[^>]*aria-controls="test-tree-1"/)
  assert.match(html, /id="test-tree-1"[\s\S]*data-child-tree="1"/)
  assert.match(html, /href="https:\/\/github\.com\/Easemob-Community\/example"[^>]*target="_blank"[^>]*rel="noreferrer"/)
  assert.match(html, /chevron/)
})

test('sidebar uses desktop non-collapsible and mobile collapsible trees with a drawer title', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsSidebar.vue'
  const code = await compile(filename, 'docs-sidebar')
  async function render(mobile) {
    const app = Vue.createSSRApp({
      setup: () => ({
        mobile,
        sectionSidebar: items,
        currentSection: { label: '组件', link: '/components/button' },
        emit() {},
      }),
      render: new Function('Vue', code)(Vue),
    })
    app.component('DocsNavigationTree', {
      props: ['collapsible', 'items'],
      render: props => Vue.h('div', { 'data-tree': '', 'data-collapsible': String(props.collapsible), 'data-count': props.items.length }),
    })
    return renderToString(app)
  }

  const desktop = await render(false)
  assert.match(desktop, /aria-label="文档页面导航"/)
  assert.match(desktop, /data-collapsible="false"/)
  assert.match(desktop, /data-count="2"/)
  assert.doesNotMatch(desktop, /docs-sidebar__title/)

  const mobile = await render(true)
  assert.match(mobile, /docs-sidebar__title ignore-header[^>]*>组件</)
  assert.match(mobile, /data-collapsible="true"/)
})

test('docs layout mounts the custom sidebar instead of a VitePress sidebar', async () => {
  const filename = '.vitepress/theme/components/navigation/DocsLayout.vue'
  const code = await compile(filename, 'docs-layout-sidebar')
  const app = Vue.createSSRApp({
    setup: () => ({
      hasSidebar: true,
      hasAside: false,
      pageName: 'components_button',
      theme: {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('DocsSidebar', { render: () => Vue.h('nav', { 'data-custom-sidebar': '' }) })
  app.component('DocsToc', { render: () => Vue.h('div') })
  app.component('DocsLocalNav', { render: () => Vue.h('div') })
  app.component('Content', { render: () => Vue.h('div') })
  app.component('VPDocFooter', { render: () => Vue.h('div') })
  const html = await renderToString(app)
  assert.match(html, /data-custom-sidebar/)
  assert.doesNotMatch(html, /VPSidebar/)
})

test('sidebar styles provide Nuxt row metrics, independent scrolling and mobile targets', () => {
  const css = read('.vitepress/theme/styles/navigation-sidebar.css')
  assert.match(css, /position:\s*sticky/)
  assert.match(css, /top:\s*var\(--docs-header-total\)/)
  assert.match(css, /overflow-y:\s*auto/)
  assert.match(css, /min-height:\s*32px/)
  assert.match(css, /@media\s*\(max-width:\s*1023px\)[\s\S]*min-height:\s*44px/)
  assert.match(css, /font-size:\s*0\.875rem/)
  assert.match(css, /:focus-visible/)
})
