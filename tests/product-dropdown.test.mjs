import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const filename = '.vitepress/theme/components/UiKitDocsSwitcher.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  assert.equal(existsSync(fileUrl), true, 'product dropdown component should exist')
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function renderSwitcher(currentKey) {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'uikit-docs-switcher',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const options = [
    { key: 'portal', label: '社区首页', link: '/', icon: 'layers', description: '浏览环信开发者生态与社区方案' },
    { key: 'im', label: '单群聊 UIKit', link: '/vue/', icon: 'message', description: 'Vue 单群聊界面组件与接入指南' },
    { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/', icon: 'mobile', description: '跨平台移动应用组件与页面指南' },
    { key: 'solutions', label: '解决方案', link: '/solutions/', icon: 'package', description: '面向真实业务场景的技术方案' },
  ]
  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({
    setup: () => ({
      currentKey,
      currentOption: options.find(option => option.key === currentKey),
      dropdownId: 'test-product-options',
      open: true,
      options,
      toggle() {},
      switchTo() {},
      openOnHover() {},
      closeOnHover() {},
    }),
    render,
  })
  app.component('AppIcon', { props: ['name'], render: props => Vue.h('svg', { 'aria-hidden': 'true', 'data-icon': props.name }) })
  return renderToString(app)
}

async function renderLayoutNavigation(showProductSwitcher) {
  const filename = '.vitepress/theme/components/navigation/SiteHeader.vue'
  const { descriptor, errors: parseErrors } = parse(
    readFileSync(new URL(`../${filename}`, import.meta.url), 'utf8'),
    { filename },
  )
  assert.deepEqual(parseErrors, [])
  const { code, errors } = compileTemplate({
    id: 'site-header-products',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const app = Vue.createSSRApp({
    setup: () => ({
      open: true,
      globalNav: [],
      categories: [],
      isCommunityHome: !showProductSwitcher,
      logo: '/logo-light.png',
      site: { title: '环信开发者社区文档站' },
      toggleMenu() {},
      closeMenu() {},
    }),
    render: new Function('Vue', code)(Vue),
  })
  app.component('UiKitDocsSwitcher', {
    render: () => Vue.h('button', { class: 'product-switcher-stub' }, '产品切换'),
  })
  app.component('DocsRepoLinks', {
    render: () => Vue.h('a', { class: 'repo-links-stub' }, 'GitHub'),
  })
  for (const name of ['SiteHeaderNav', 'VPNavBarSearch', 'SiteColorModeButton', 'SiteHeaderToggle', 'DocsSectionNav', 'AppTooltip']) {
    app.component(name, { render: () => Vue.h('div') })
  }
  return renderToString(app)
}

test('community home omits both product switchers without removing them from documentation pages', async () => {
  const homeHtml = await renderLayoutNavigation(false)
  const docsHtml = await renderLayoutNavigation(true)

  assert.equal(homeHtml.match(/class="product-switcher-stub"/g)?.length ?? 0, 0)
  assert.equal(docsHtml.match(/class="product-switcher-stub"/g)?.length ?? 0, 2)
})

test('repository links appear in desktop and mobile navigation on home and documentation pages', async () => {
  for (const showProductSwitcher of [false, true]) {
    const html = await renderLayoutNavigation(showProductSwitcher)
    assert.equal(html.match(/class="repo-links-stub"/g)?.length, 2)
  }
})

test('product switcher renders an accessible disclosure with styled navigation options', async () => {
  const html = await renderSwitcher('uniapp')

  assert.match(html, /<button[^>]*type="button"[^>]*aria-expanded="true"[^>]*aria-controls="test-product-options"/)
  assert.match(html, /aria-label="切换 UIKit 文档，当前 uniApp UIKit"/)
  assert.match(html, /<ul[^>]*id="test-product-options"/)
  assert.match(html, /href="\/uniapp\/"[^>]*aria-current="page"/)
  assert.match(html, /data-icon="mobile"/)
  assert.match(html, /跨平台移动应用组件与页面指南/)
  assert.doesNotMatch(html, /<select|role="menu"/)
})

test('product switcher exposes solutions as a first-class documentation tree', async () => {
  const html = await renderSwitcher('solutions')

  assert.match(html, /aria-label="切换 UIKit 文档，当前 解决方案"/)
  assert.match(html, /href="\/solutions\/"[^>]*aria-current="page"/)
})

test('compiled styles keep the custom product dropdown usable in the mobile menu', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'uikit-docs-switcher',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /\.site-header__body \.uikit-docs-switcher\s*\{[^}]*display:\s*block/)
  assert.match(code, /\.site-header__body \.uikit-docs-switcher__trigger\s*\{[^}]*min-height:\s*48px/)
})
