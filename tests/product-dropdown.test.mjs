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
    { key: 'im', label: '单群聊 UIKit', link: '/' },
    { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/' },
    { key: 'solutions', label: '解决方案', link: '/solutions/' },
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
    }),
    render,
  })
  return renderToString(app)
}

test('product switcher renders an accessible disclosure with styled navigation options', async () => {
  const html = await renderSwitcher('uniapp')

  assert.match(html, /<button[^>]*type="button"[^>]*aria-expanded="true"[^>]*aria-controls="test-product-options"/)
  assert.match(html, /aria-label="切换 UIKit 文档，当前 uniApp UIKit"/)
  assert.match(html, /<ul[^>]*id="test-product-options"/)
  assert.match(html, /href="\/uniapp\/"[^>]*aria-current="page"/)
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
  assert.match(code, /\.VPNavScreen \.uikit-docs-switcher\s*\{[^}]*display:\s*block/)
  assert.match(code, /\.VPNavScreen \.uikit-docs-switcher__trigger\s*\{[^}]*min-height:\s*48px/)
})
