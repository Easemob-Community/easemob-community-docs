import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const filename = '.vitepress/theme/components/home/HomeCodeShowcase.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function transpileToUrl(relativePath) {
  const source = readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
}

async function loadTypescript(relativePath) {
  return import(await transpileToUrl(relativePath))
}

async function renderShowcase(showcase) {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'home-code-showcase',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const activeExample = showcase.examples[0]
  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({
    setup: () => ({
      folder: showcase.folder,
      ariaLabel: showcase.ariaLabel,
      examples: showcase.examples,
      files: showcase.examples.map(example => example.files[0]),
      activeIndex: 0,
      activeExample,
      activeFile: activeExample.files[0],
      shouldReduceMotion: false,
      copyStatus: '',
      selectExample() {},
      selectFile() {},
      onTabKeydown() {},
      copyActiveFile() {},
    }),
    render,
  })
  app.component('AppIcon', { props: ['name'], render: () => Vue.h('span', { 'aria-hidden': 'true' }) })
  app.component('AnimatePresence', { props: ['mode', 'initial'], setup: (_, { slots }) => () => slots.default?.() })
  app.component('motion.div', { setup: (_, { slots, attrs }) => () => Vue.h('div', attrs, slots.default?.()) })
  return renderToString(app)
}

const examplesUrl = await transpileToUrl('.vitepress/theme/components/home/home-code-examples.ts')
const productSource = readFileSync(new URL('../.vitepress/theme/components/home/product-code-examples.ts', import.meta.url), 'utf8')
  .replace(/from '\.\/home-code-examples'/, `from '${examplesUrl}'`)
const { outputText: productOutput } = ts.transpileModule(productSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { callkitHomeShowcase, uniappHomeShowcase, vueHomeShowcase } = await import(`data:text/javascript;base64,${Buffer.from(productOutput).toString('base64')}`)

test('uniapp showcase renders its own scenario tabs, folder and verified source', async () => {
  const html = await renderShowcase(uniappHomeShowcase)

  assert.match(html, new RegExp(`aria-label="${uniappHomeShowcase.ariaLabel}"`))
  assert.deepEqual(uniappHomeShowcase.examples.map(example => example.label), ['安装依赖', '工程配置', '初始化'])
  assert.equal(html.match(/role="tab"/g)?.length, 3)
  assert.match(html, /<span>uniapp-uikit<\/span>/)
  assert.match(html, /uniapp-uikit \/ Terminal/)
  assert.match(html, /npm install easemob-websdk@5\.2\.1/)
  assert.match(html, /复制代码/)
})

test('product example data matches the uniapp quickstart source of truth', async () => {
  const quickstart = readFileSync(new URL('../.content/uniapp/guide/quickstart.md', import.meta.url), 'utf8')

  const flatten = example => example.files.flatMap(file => file.lines).flatMap(line => line).map(token => token.text).join('')
  const install = flatten(uniappHomeShowcase.examples[0])
  const config = flatten(uniappHomeShowcase.examples[1])
  const init = flatten(uniappHomeShowcase.examples[2])

  assert.match(install, /npm install easemob-websdk@5\.2\.1/)
  assert.ok(quickstart.includes('npm install easemob-websdk@5.2.1'))
  assert.match(config, /\^em-\(\[a-z-\]\+\)-page\$/)
  assert.ok(quickstart.includes('"^em-([a-z-]+)-page$"'))
  assert.match(config, /@\/uni_modules\/easemob-uikit-uni\/components\/pages\/em-\$1-page\/em-\$1-page\.vue/)
  assert.match(init, /initTheme\(\)/)
  assert.match(init, /EmKit\.init\(\{/)
  assert.match(init, /appkey/)
  assert.match(init, /onTokenWillExpire/)
  assert.ok(quickstart.includes('EmKit.init({'))
  assert.ok(quickstart.includes('onTokenWillExpire'))
})

test('vue home showcase reuses the verified community examples', async () => {
  assert.equal(vueHomeShowcase.folder, 'vue3-uikit')
  assert.deepEqual(vueHomeShowcase.examples.map(example => example.label), ['安装依赖', '全局注册', '组件使用'])

  const html = await renderShowcase(vueHomeShowcase)
  assert.match(html, /aria-label="Vue UIKit 代码工作台"/)
  assert.match(html, /<span>vue3-uikit<\/span>/)
  assert.match(html, /pnpm add @easemob-community\/uikit-im @easemob-community\/uikit-sdk-websdk5 pinia vue/)
})

test('callkit showcase renders tabs for Vue 3 Web, uni-app x and uni-app', async () => {
  const html = await renderShowcase(callkitHomeShowcase)

  assert.match(html, new RegExp(`aria-label="${callkitHomeShowcase.ariaLabel}"`))
  assert.deepEqual(callkitHomeShowcase.examples.map(example => example.label), ['Vue 3 (Web)', 'uni-app x', 'uni-app'])
  assert.equal(html.match(/role="tab"/g)?.length, 3)
  assert.match(html, /<span>easemob-callkit<\/span>/)
  assert.match(html, /EasemobChatCallKitProvider/)
})

test('ProductHome mounts the route-specific code showcase in its own hero', () => {
  const layout = readFileSync(new URL('../.vitepress/theme/Layout.vue', import.meta.url), 'utf8')
  const productHome = readFileSync(new URL('../.vitepress/theme/components/home/ProductHome.vue', import.meta.url), 'utf8')

  assert.match(layout, /page\.value\.relativePath === 'vue\/index\.md'/)
  assert.match(layout, /page\.value\.relativePath === 'uniapp\/index\.md'/)
  assert.match(layout, /page\.value\.relativePath === 'callkit\/index\.md'/)
  assert.match(layout, /<ProductHome v-else-if="isProductHome" :product="productHomeKey" \/>/)
  assert.doesNotMatch(layout, /home-hero-image/)
  assert.match(productHome, /<HomeCodeShowcase v-bind="showcase" \/>/)
  assert.match(productHome, /if \(props\.product === 'uniapp'\) return uniappHomeShowcase/)
  assert.match(productHome, /if \(props\.product === 'callkit'\) return callkitHomeShowcase/)
})

test('product home no longer depends on the VitePress VPHero image container', () => {
  const descriptor = parse(readFileSync(new URL('../.vitepress/theme/Layout.vue', import.meta.url), 'utf8'), { filename: 'Layout.vue' }).descriptor
  const style = descriptor.styles.map(block => block.content).join('\n')

  assert.doesNotMatch(style, /VPHero/)
  assert.match(style, /\.home-layout\s+:deep\(\.VPContent\)\s*\{[^}]*padding-top:\s*0/s)
})
