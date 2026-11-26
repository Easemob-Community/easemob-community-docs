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

async function loadNavigation() {
  const filename = '.vitepress/theme/docs-navigation.ts'
  const source = read(filename)
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

const groups = [
  { text: '开始', items: [{ text: '快速开始', link: '/uniapp/guide/quickstart' }] },
  { text: '页面', items: [{ text: '聊天页', link: '/uniapp/guide/pages-chat' }] },
  { text: '更新日志', items: [{ text: '查看更新日志', link: '/uniapp/guide/changelog' }] },
  { text: '智能客服（客户全场景方案）', items: [{ text: '方案总览', link: '/solutions/customer-service/' }] },
]

test('IM keeps the sidebar already scoped to its current documentation tree', async () => {
  const { resolveSectionSidebar } = await loadNavigation()
  assert.deepEqual(resolveSectionSidebar(groups, { label: '指南', link: '/guide/quickstart' }, 'im'), groups)
})

test('uniApp returns only the current category pages', async () => {
  const { resolveSectionSidebar } = await loadNavigation()
  assert.deepEqual(
    resolveSectionSidebar(groups, { label: '页面', link: '/uniapp/guide/pages-conversation', sidebarGroups: ['页面'] }, 'uniapp'),
    [{ text: '聊天页', link: '/uniapp/guide/pages-chat' }],
  )
})

test('a category spanning several groups keeps the group headings so 更新日志 stays visible', async () => {
  const { resolveSectionSidebar } = await loadNavigation()
  const sidebar = resolveSectionSidebar(groups, {
    label: '指南',
    link: '/uniapp/guide/quickstart',
    sidebarGroups: ['开始', '更新日志'],
  }, 'uniapp')

  assert.deepEqual(sidebar.map(item => item.text), ['开始', '更新日志'])
  assert.deepEqual(sidebar[1].items, [{ text: '查看更新日志', link: '/uniapp/guide/changelog' }])
})

test('solutions uses its explicit sidebar group and unknown sections fail closed', async () => {
  const { resolveSectionSidebar } = await loadNavigation()
  assert.deepEqual(
    resolveSectionSidebar(groups, {
      label: '智能客服',
      link: '/solutions/customer-service/',
      sidebarGroup: '智能客服（客户全场景方案）',
    }, 'solutions'),
    [{ text: '方案总览', link: '/solutions/customer-service/' }],
  )
  assert.deepEqual(resolveSectionSidebar(groups, { label: '未知', link: '/unknown' }, 'uniapp'), [])
})

test('active links normalize generated html, index routes and hashes', async () => {
  const { isDocsNavActive } = await loadNavigation()
  assert.equal(isDocsNavActive('guide/quickstart.md', '/guide/quickstart'), true)
  assert.equal(isDocsNavActive('guide/quickstart.html', '/guide/quickstart#install'), true)
  assert.equal(isDocsNavActive('solutions/index.md', '/solutions/'), true)
  assert.equal(isDocsNavActive('components/button.md', '/components/button'), true)
  assert.equal(isDocsNavActive('components/button.md', '/components/provider'), false)
  assert.equal(isDocsNavActive('guide/quickstart.md', 'https://github.com/example'), false)
})

test('sidebar icons use exact routes, semantic labels and safe fallbacks', async () => {
  const { getDocsSidebarIcon } = await loadNavigation()
  assert.equal(getDocsSidebarIcon({ text: '快速开始', link: '/guide/quickstart' }, 1), 'rocket')
  assert.equal(getDocsSidebarIcon({ text: 'Button 按钮', link: '/components/button' }, 1), 'component')
  assert.equal(getDocsSidebarIcon({ text: '未登记页面', link: '/unknown' }, 1), 'file')
  assert.equal(getDocsSidebarIcon({ text: '未登记分组', items: [] }, 0), 'folder')
  assert.equal(getDocsSidebarIcon({ items: [{ text: '子页面', link: '/child' }] }, 0), 'folder')
  assert.equal(getDocsSidebarIcon({ link: '/untitled' }, 1), 'file')
})

async function renderLayout({ layout, relativePath }) {
  const filename = '.vitepress/theme/Layout.vue'
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const compiled = compileTemplate({
    id: 'docs-nuxt-layout',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(compiled.errors, [])

  const app = Vue.createSSRApp({
    setup: () => ({
      frontmatter: { layout, hero: {} },
      isDocsLayout: layout !== 'home',
      hasDocsCategories: false,
      isCommunityHome: relativePath === 'index.md',
      heroVersionText: '',
    }),
    render: new Function('Vue', compiled.code)(Vue),
  })
  app.component('SiteHeader', { render: () => Vue.h('header', { 'data-site-header': '' }) })
  app.component('DocsLayout', {
    setup: (_, { slots }) => () => Vue.h('main', { 'data-docs-layout': '' }, slots['doc-before']?.()),
  })
  app.component('Layout', {
    setup: (_, { slots }) => () => Vue.h('div', { 'data-home-layout': '' }, [
      slots['home-hero-before']?.(),
      slots['home-hero-info']?.(),
    ]),
  })
  app.component('Content', { render: () => Vue.h('main', { 'data-raw-content': '' }) })
  app.component('CommunityHome', { render: () => Vue.h('div', { 'data-community-home': '' }) })
  app.component('DocsHeroInfo', { render: () => Vue.h('div', { 'data-hero-info': '' }) })
  app.component('DocsBreadcrumb', { render: () => Vue.h('div', { 'data-breadcrumb': '' }) })
  app.component('CheckUpdates', { render: () => Vue.h('div', { 'data-check-updates': '' }) })
  app.component('BackToTop', { render: () => Vue.h('div', { 'data-back-to-top': '' }) })
  return renderToString(app)
}

test('documentation uses the custom shell with breadcrumb and persistent utilities', async () => {
  const html = await renderLayout({ layout: 'doc', relativePath: 'guide/quickstart.md' })
  assert.match(html, /data-site-header/)
  assert.match(html, /data-docs-layout/)
  assert.match(html, /data-breadcrumb/)
  assert.match(html, /data-check-updates/)
  assert.match(html, /data-back-to-top/)
  assert.doesNotMatch(html, /data-home-layout/)
})

test('home keeps portal and hero slots under the shared site header', async () => {
  const html = await renderLayout({ layout: 'home', relativePath: 'index.md' })
  assert.match(html, /data-site-header/)
  assert.match(html, /data-home-layout/)
  assert.match(html, /data-community-home/)
  assert.match(html, /data-hero-info/)
  assert.doesNotMatch(html, /data-docs-layout/)
})

test('layout false bypasses every navigation and utility wrapper', async () => {
  const html = await renderLayout({ layout: false, relativePath: 'standalone.md' })
  assert.match(html, /data-raw-content/)
  assert.doesNotMatch(html, /data-site-header|data-docs-layout|data-home-layout|data-check-updates/)
})
