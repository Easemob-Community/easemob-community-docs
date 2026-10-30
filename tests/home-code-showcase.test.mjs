import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileStyle, compileTemplate, parse } from '@vue/compiler-sfc'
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

async function loadTypescript(relativePath) {
  const source = readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

async function renderShowcase() {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'home-code-showcase',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const { homeCodeExamples } = await loadTypescript('.vitepress/theme/components/home/home-code-examples.ts')
  const activeExample = homeCodeExamples[0]
  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({
    setup: () => ({
      folder: 'vue3-uikit',
      ariaLabel: 'Vue UIKit 代码工作台',
      examples: homeCodeExamples,
      files: homeCodeExamples.map(example => example.files[0]),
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

test('code showcase renders accessible scenario tabs, a file tree and real source', async () => {
  const html = await renderShowcase()

  assert.match(html, /role="tablist"[^>]*aria-label="代码示例"|aria-label="代码示例"[^>]*role="tablist"/)
  assert.equal(html.match(/role="tab"/g)?.length, 3)
  assert.match(html, /安装依赖/)
  assert.match(html, /全局注册/)
  assert.match(html, /组件使用/)
  assert.match(html, /role="tab"[^>]*aria-selected="true"[^>]*tabindex="0"/)
  assert.match(html, /role="tabpanel"/)
  assert.match(html, /aria-label="示例文件"/)
  assert.equal(html.match(/aria-pressed=/g)?.length, 3)
  assert.match(html, /pnpm add @easemob-community\/uikit-im @easemob-community\/uikit-sdk-websdk5 pinia vue/)
  assert.match(html, /复制代码/)
  assert.match(html, /<pre[^>]*tabindex="0"[^>]*aria-label="当前示例源码，可横向滚动"/)
  assert.match(html, /role="status"/)
})

test('code showcase identifies the example as a Vue 3 UIKit project', async () => {
  const html = await renderShowcase()

  assert.match(html, /<span>vue3-uikit<\/span>/)
  assert.match(html, /vue3-uikit \/ Terminal/)
})

test('code examples contain the verified registration and component snippets', async () => {
  const { homeCodeExamples } = await loadTypescript('.vitepress/theme/components/home/home-code-examples.ts')

  assert.deepEqual(homeCodeExamples.map(example => example.label), ['安装依赖', '全局注册', '组件使用'])
  const flatten = example => example.files.flatMap(file => file.lines).flatMap(line => line).map(token => token.text).join('')
  assert.match(flatten(homeCodeExamples[1]), /import '@easemob-community\/uikit-im\/websdk5'/)
  assert.match(flatten(homeCodeExamples[1]), /app\.use\(createPinia\(\)\)/)
  assert.match(flatten(homeCodeExamples[2]), /<em-button type="primary">发送消息<\/em-button>/)
})

test('code showcase styles include focus, overflow, mobile and reduced-motion states', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'home-code-showcase',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /var\(--doc-radius-(md|lg|xl)\)/)
  assert.match(code, /var\(--doc-motion-(fast|base)\)/)
  assert.match(code, /:focus-visible/)
  assert.match(code, /overflow-x:\s*auto/)
  assert.match(code, /@media\s*\(max-width:\s*640px\)[\s\S]*min-block-size:\s*44px/)
  assert.match(code, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})

test('copyText reports success and gracefully handles unavailable or rejected clipboard writes', async t => {
  const { copyText } = await loadTypescript('.vitepress/theme/components/home/copy-text.ts')
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  t.afterEach(() => {
    if (original) Object.defineProperty(globalThis, 'navigator', original)
    else delete globalThis.navigator
  })

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async value => assert.equal(value, 'pnpm add uikit') } },
  })
  assert.equal(await copyText('pnpm add uikit'), true)

  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} })
  assert.equal(await copyText('pnpm add uikit'), false)

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async () => { throw new Error('denied') } } },
  })
  assert.equal(await copyText('pnpm add uikit'), false)
})
