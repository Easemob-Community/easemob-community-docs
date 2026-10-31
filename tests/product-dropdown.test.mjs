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

async function renderLayoutNavigation() {
  const filename = '.vitepress/theme/components/navigation/SiteHeader.vue'
  const navFilename = '.vitepress/theme/components/navigation/SiteHeaderNav.vue'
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
  const navDescriptor = parse(readFileSync(new URL(`../${navFilename}`, import.meta.url), 'utf8'), {
    filename: navFilename,
  }).descriptor
  const nav = compileTemplate({
    id: 'site-header-nav-products',
    filename: navFilename,
    source: navDescriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(nav.errors, [])

  const app = Vue.createSSRApp({
    setup: () => ({
      open: true,
      globalNav: [
        { text: '首页', link: '/' },
        { text: '指南', link: '/guide/quickstart' },
        { text: '组件', link: '/components/button' },
        { text: '解决方案', link: '/solutions/' },
      ],
      categories: [],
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
  app.component('SiteHeaderNav', {
    props: ['items', 'variant'],
    setup: props => ({
      items: props.items,
      variant: props.variant || 'desktop',
      openIndex: null,
      isItemActive: () => false,
      toggleGroup() {},
      setGroupOpen() {},
      emit() {},
    }),
    render: new Function('Vue', nav.code)(Vue),
  })
  app.component('DocsRepoLinks', {
    render: () => Vue.h('a', { class: 'repo-links-stub' }, 'GitHub'),
  })
  for (const name of ['VPNavBarSearch', 'SiteColorModeButton', 'SiteHeaderToggle', 'DocsSectionNav', 'AppTooltip']) {
    app.component(name, { render: () => Vue.h('div') })
  }
  return renderToString(app)
}

test('desktop and mobile product switchers follow the home link in the shared global navigation', async () => {
  const html = await renderLayoutNavigation()

  assert.equal(html.match(/class="product-switcher-stub"/g)?.length ?? 0, 2)
  assert.equal(html.match(/<button class="product-switcher-stub"/g)?.length ?? 0, 2)
  for (const home of html.matchAll(/>首页<\/a>/g)) {
    const following = html.slice(home.index)
    assert.ok(following.indexOf('product-switcher-stub') < following.indexOf('>指南</a>'))
  }
  const brand = html.slice(html.indexOf('site-header__brand'), html.indexOf('site-header__center'))
  assert.doesNotMatch(brand, /product-switcher-stub/)
})

test('repository links appear in both desktop and mobile navigation', async () => {
  const html = await renderLayoutNavigation()
  assert.equal(html.match(/class="repo-links-stub"/g)?.length, 2)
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
  assert.match(code, /\.site-header__body \.uikit-docs-switcher__popover\s*\{[^}]*min-width:\s*0/)
})

test('desktop dropdowns bridge the 8px hover gap so the pointer can reach the options', () => {
  const navSource = readFileSync(
    new URL('../.vitepress/theme/components/navigation/SiteHeaderNav.vue', import.meta.url),
    'utf8',
  )
  const navBridge = navSource.match(/\.site-header-nav--desktop \.site-header-nav__dropdown::before\s*\{[\s\S]*?\}/)
  assert.ok(navBridge, 'SiteHeaderNav desktop dropdown must include a ::before hover bridge over the gap')
  assert.match(navBridge[0], /content:\s*'/)
  assert.match(navBridge[0], /top:\s*-8px/)
  assert.match(navBridge[0], /height:\s*8px/)

  const switcherSource = readFileSync(fileUrl, 'utf8')
  const switcherBridge = switcherSource.match(/\.uikit-docs-switcher__popover::before\s*\{[\s\S]*?\}/)
  assert.ok(switcherBridge, 'UiKitDocsSwitcher popover must include a ::before hover bridge over the gap')
  assert.match(switcherBridge[0], /content:\s*'/)
  assert.match(switcherBridge[0], /top:\s*-8px/)
  assert.match(switcherBridge[0], /height:\s*8px/)
})
