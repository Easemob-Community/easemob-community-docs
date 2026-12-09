import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const root = new URL('../', import.meta.url)
const productHomeFile = '.vitepress/theme/components/home/ProductHome.vue'
const productHomeSource = readFileSync(new URL(productHomeFile, root), 'utf8')

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

async function loadCopy() {
  const { outputText } = ts.transpileModule(
    read('.vitepress/theme/components/home/product-home-content.ts'),
    { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } },
  )
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

function compileProductHome() {
  const { descriptor, errors } = parse(productHomeSource, { filename: productHomeFile })
  assert.deepEqual(errors, [])
  const { code, errors: templateErrors } = compileTemplate({
    id: 'product-home',
    filename: productHomeFile,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(templateErrors, [])
  return new Function('Vue', code)(Vue)
}

function registerStubs(app) {
  app.component('AppIcon', {
    props: ['name'],
    render: props => Vue.h('span', { 'data-icon': props.name }),
  })
  app.component('MotionConfig', {
    props: ['reducedMotion'],
    setup: (_, { slots }) => () => slots.default?.(),
  })
  app.component('motion.a', {
    setup: (_, { slots, attrs }) => () => Vue.h('a', attrs, slots.default?.()),
  })
  app.component('HomeCodeShowcase', {
    props: ['folder'],
    render: props => Vue.h('div', { 'data-code-showcase': props.folder }),
  })
  app.component('HomeSectionHeading', {
    props: ['id', 'eyebrow', 'title', 'description'],
    render: props => Vue.h('div', { 'data-section-heading': props.title }),
  })
  app.component('Content', {
    render: () => Vue.h('div', { 'data-markdown': '' }),
  })
}

const heroCopy = {
  name: 'Easemob UIKit',
  text: 'Vue 3 即时通讯 UI 组件库',
  tagline: '基于环信 Web IM SDK 构建的高质量 Vue 3 组件库。',
  actions: [
    { theme: 'brand', text: '快速开始', link: '/guide/quickstart' },
    { theme: 'alt', text: '组件预览', link: '/components/button' },
  ],
}
const featureCopy = [
  { title: '组件丰富', details: '覆盖 IM 常见 UI 需求。' },
  { title: '主题定制', details: '一键切换品牌色。' },
  { title: 'H5 适配', details: '移动端安全区与手势。' },
  { title: 'TypeScript', details: '类型完整推导。' },
  { title: '业务模块', details: '会话、聊天、通讯录。' },
  { title: '暗色模式', details: '一键切换暗色主题。' },
]

async function renderProductHome(product, features = featureCopy) {
  const { productHomeCopy } = await loadCopy()
  const content = productHomeCopy[product]
  const render = compileProductHome()
  const app = Vue.createSSRApp({
    setup: () => ({
      product,
      productLabel: product === 'uniapp' ? 'uniApp UIKit' : product === 'callkit' ? 'Easemob CallKit' : 'Easemob UIKit',
      content,
      hero: heroCopy,
      actions: heroCopy.actions,
      features: features.map((feature, index) => ({
        ...feature,
        icon: content.featureIcons[index],
      })),
      version: 'v3.13.0',
      showcase: { folder: product === 'uniapp' ? 'uniapp-uikit' : product === 'callkit' ? 'easemob-callkit' : 'vue3-uikit' },
      shouldReduceMotion: false,
      copyStatus: '',
      copyInstallCommand() {},
    }),
    render,
  })
  registerStubs(app)
  return renderToString(app)
}

test('vue product home mirrors the community home hero and capability sections', async () => {
  const { productHomeCopy } = await loadCopy()
  const html = await renderProductHome('vue')

  assert.equal(html.match(/<main/g)?.length, 1)
  assert.match(html, /class="[^"]*product-home-page[^"]*product-home-page--vue/)
  assert.match(html, /Vue 3 · TypeScript · 即时通讯 UI 组件库/)
  assert.match(html, /v3\.13\.0/)
  assert.match(html, /<h1[^>]*>[\s\S]*Easemob UIKit[\s\S]*Vue 3 即时通讯 UI 组件库[\s\S]*<\/h1>/)
  assert.match(html, /基于环信 Web IM SDK 构建的高质量 Vue 3 组件库。/)
  assert.match(html, /home-button--primary[^>]*href="\/guide\/quickstart"/)
  assert.match(html, /home-button--secondary[^>]*href="\/components\/button"/)
  assert.match(html, new RegExp(productHomeCopy.vue.installCommand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  assert.match(html, /aria-label="复制安装命令"/)
  for (const signal of productHomeCopy.vue.signals)
    assert.match(html, new RegExp(signal))
  assert.match(html, /data-code-showcase="vue3-uikit"/)
  assert.match(html, /data-section-heading="从原子组件到业务容器"/)
  assert.match(html, /data-icon="component"/)
  assert.match(html, /data-icon="palette"/)
  assert.match(html, /data-icon="moon"/)
  assert.equal(html.match(/class="product-capability home-reveal"/g)?.length, 6)
  assert.match(html, /data-markdown/)
  assert.match(html, /现在就把 UIKit 接进你的 Vue 3 项目/)
  assert.match(html, /https:\/\/github\.com\/Easemob-Community\/easemob-uikit-vue/)
})

test('uniapp product home swaps signals, install command and four capabilities', async () => {
  const { productHomeCopy } = await loadCopy()
  const html = await renderProductHome('uniapp', [
    { title: '五端统一组件', details: '覆盖 App 三端、H5 与微信小程序。' },
    { title: '完整 IM 场景', details: '会话、单聊与群聊。' },
    { title: '业务可扩展', details: '自定义消息与 AI 流式。' },
    { title: '可定制与可维护', details: '主题、文案与行为开关。' },
  ])

  assert.match(html, /product-home-page--uniapp/)
  assert.match(html, /uni-app x · 蒸汽模式 · 五端统一/)
  assert.match(html, /data-code-showcase="uniapp-uikit"/)
  assert.match(html, /data-section-heading="一套组件，覆盖五个平台"/)
  assert.equal(html.match(/class="product-capability home-reveal"/g)?.length, 4)
  for (const signal of productHomeCopy.uniapp.signals)
    assert.match(html, new RegExp(signal))
  assert.match(html, /npm install easemob-websdk@5\.2\.1/)
  assert.match(html, /在 uni-app x 工程里跑起来/)
})

test('callkit product home renders cross-platform signals, install command and six capabilities', async () => {
  const { productHomeCopy } = await loadCopy()
  const html = await renderProductHome('callkit')

  assert.match(html, /product-home-page--callkit/)
  assert.match(html, /data-code-showcase="easemob-callkit"/)
  assert.match(html, /data-section-heading="从信令状态机到跨端通话容器"/)
  assert.equal(html.match(/class="product-capability home-reveal"/g)?.length, 6)
  for (const signal of productHomeCopy.callkit.signals)
    assert.match(html, new RegExp(signal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  assert.match(html, /pnpm add @easemob-community\/callkit-vue3-v5/)
})

test('product home reads hero, features and the per-route showcase from data', () => {
  assert.match(productHomeSource, /useData\(\)/)
  assert.match(productHomeSource, /frontmatter\.value\.hero/)
  assert.match(productHomeSource, /frontmatter\.value\.features/)
  assert.match(productHomeSource, /if \(props\.product === 'uniapp'\) return uniappHomeShowcase/)
  assert.match(productHomeSource, /if \(props\.product === 'callkit'\) return callkitHomeShowcase/)
  assert.match(productHomeSource, /import\.meta\.env\.EASEMOB_UIKIT_UNIAPP_VERSION/)
  assert.match(productHomeSource, /import\.meta\.env\.EASEMOB_UIKIT_CALLKIT_VERSION/)
  assert.match(productHomeSource, /<Content \/>/)
  assert.match(productHomeSource, /<MotionConfig reduced-motion="user">/)
})

test('product home content keeps the three products, install commands and CTA targets', async () => {
  const { productHomeCopy } = await loadCopy()

  assert.deepEqual(Object.keys(productHomeCopy).sort(), ['callkit', 'uniapp', 'vue'])
  assert.equal(productHomeCopy.vue.featureIcons.length, 6)
  assert.equal(productHomeCopy.uniapp.featureIcons.length, 4)
  assert.equal(productHomeCopy.callkit.featureIcons.length, 6)
  assert.equal(productHomeCopy.vue.cta.primary.link, '/guide/quickstart')
  assert.equal(productHomeCopy.uniapp.cta.primary.link, '/uniapp/guide/quickstart')
  assert.equal(productHomeCopy.callkit.cta.primary.link, '/callkit/guide/quickstart')
  assert.match(productHomeCopy.vue.installCommand, /^pnpm add @easemob-community\/uikit-im/)
  assert.match(productHomeCopy.uniapp.installCommand, /^npm install easemob-websdk@/)
  assert.match(productHomeCopy.callkit.installCommand, /^pnpm add @easemob-community\/callkit-vue3-v5/)
  assert.ok(productHomeCopy.vue.cta.secondary.link.startsWith('https://github.com/Easemob-Community/'))
  assert.ok(productHomeCopy.uniapp.cta.secondary.link.startsWith('https://github.com/Easemob-Community/'))
  assert.ok(productHomeCopy.callkit.cta.secondary.link.startsWith('https://github.com/Easemob-Community/'))
})

test('layout routes product home pages to ProductHome instead of VPHero', async () => {
  const filename = '.vitepress/theme/Layout.vue'
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const { code, errors: templateErrors } = compileTemplate({
    id: 'product-home-layout',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(templateErrors, [])

  async function renderLayout(relativePath) {
    const app = Vue.createSSRApp({
      setup: () => ({
        frontmatter: { layout: 'home', hero: {} },
        isDocsLayout: false,
        hasDocsCategories: false,
        isCommunityHome: relativePath === 'index.md',
        isProductHome: relativePath === 'vue/index.md' || relativePath === 'uniapp/index.md' || relativePath === 'callkit/index.md',
        productHomeKey: relativePath === 'uniapp/index.md' ? 'uniapp' : relativePath === 'callkit/index.md' ? 'callkit' : 'vue',
        heroVersionText: '',
      }),
      render: new Function('Vue', code)(Vue),
    })
    app.component('SiteHeader', { render: () => Vue.h('header', { 'data-site-header': '' }) })
    app.component('DocsLayout', { setup: (_, { slots }) => () => Vue.h('div', slots['doc-before']?.()) })
    app.component('Layout', { setup: (_, { slots }) => () => Vue.h('div', slots['home-hero-before']?.()) })
    app.component('ProductHome', {
      props: ['product'],
      render: props => Vue.h('main', { 'data-product-home': props.product }),
    })
    for (const name of ['CommunityHome', 'Content', 'DocsBreadcrumb', 'DocsHeroInfo', 'CheckUpdates', 'BackToTop']) {
      app.component(name, { render: () => Vue.h('div') })
    }
    return renderToString(app)
  }

  assert.match(await renderLayout('vue/index.md'), /data-product-home="vue"/)
  assert.match(await renderLayout('uniapp/index.md'), /data-product-home="uniapp"/)
  assert.match(await renderLayout('callkit/index.md'), /data-product-home="callkit"/)
  assert.doesNotMatch(await renderLayout('index.md'), /data-product-home/)
})

test('product home styles reuse home tokens and stay responsive', () => {
  const entry = read('.vitepress/theme/style.css')
  const style = read('.vitepress/theme/styles/product-home.css')

  assert.match(entry, /@import\s+['"]\.\/styles\/product-home\.css['"]\s*;/)
  assert.match(style, /var\(--home-card-bg\)/)
  assert.match(style, /var\(--doc-radius-2xl\)/)
  assert.match(style, /grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/)
  assert.match(style, /@media\s*\(max-width:\s*1120px\)/)
  assert.match(style, /@media\s*\(max-width:\s*640px\)/)
  assert.match(style, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  assert.doesNotMatch(style, /100vw/)
})
