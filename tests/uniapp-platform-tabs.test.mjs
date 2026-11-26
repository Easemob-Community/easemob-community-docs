import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const filename = '.vitepress/components/UniAppPlatformTabs.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)
const componentSource = readFileSync(fileUrl, 'utf8')

// 组件自身只依赖相对模块（平台注册表 + 组合式函数）。这里按源码里的 import
// 预加载它们，把 `import { a } from '../x.mjs'` 改写成从注入的模块表解构，
// 这样仍能在 Node 里执行真正的 <script setup>，而不是复制一份状态到测试里。
const componentModules = new Map()
for (const match of componentSource.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
  const specifier = match[1]
  if (!componentModules.has(specifier))
    componentModules.set(specifier, await import(new URL(specifier, fileUrl).href))
}

function readDescriptor() {
  assert.equal(existsSync(fileUrl), true, 'uniApp platform tabs component should exist')
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

function loadComponent() {
  const descriptor = readDescriptor()
  const script = compileScript(descriptor, { id: 'uniapp-platform-tabs', inlineTemplate: true })
  let code = script.content
    .replace(/import\s*\{([^}]+)\}\s*from\s*['"]vue['"]/g, (_, names) => {
      const bindings = names.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')
      return `const {${bindings}} = Vue`
    })
    .replace(/import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]/g, (_, names, specifier) => {
      const bindings = names.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')
      return `const {${bindings}} = __modules[${JSON.stringify(specifier)}]`
    })
    .replace('export default', 'return')

  assert.doesNotMatch(code, /^\s*import\s/m, '组件不应残留未处理的 import')

  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return new Function('Vue', '__modules', outputText)(Vue, Object.fromEntries(componentModules))
}

const slots = {
  android: () => Vue.h('p', 'ANDROID_SCREENSHOTS'),
  harmony: () => Vue.h('p', 'HARMONY_SCREENSHOTS'),
}

function createTestRenderer() {
  const remove = (node) => {
    if (!node.parent)
      return
    const index = node.parent.children.indexOf(node)
    if (index >= 0)
      node.parent.children.splice(index, 1)
    node.parent = null
  }
  return Vue.createRenderer({
    patchProp(element, key, previousValue, nextValue) {
      element.props[key] = nextValue
    },
    insert(child, parent, anchor = null) {
      remove(child)
      child.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      if (index >= 0)
        parent.children.splice(index, 0, child)
      else
        parent.children.push(child)
    },
    remove,
    createElement(type) {
      return {
        type,
        props: {},
        children: [],
        parent: null,
        focus() { this.props.focused = true },
      }
    },
    createText: text => ({ type: 'text', text, parent: null }),
    createComment: text => ({ type: 'comment', text, parent: null }),
    setText(node, text) { node.text = text },
    setElementText(element, text) {
      element.children = [{ type: 'text', text, parent: element }]
    },
    parentNode: node => node.parent,
    nextSibling(node) {
      if (!node.parent)
        return null
      const index = node.parent.children.indexOf(node)
      return node.parent.children[index + 1] ?? null
    },
    querySelector: () => null,
  })
}

function findAll(node, predicate, matches = []) {
  if (predicate(node))
    matches.push(node)
  for (const child of node.children ?? [])
    findAll(child, predicate, matches)
  return matches
}

function textContent(node) {
  if (node.type === 'text')
    return node.text
  return (node.children ?? []).map(textContent).join('')
}

function panelTag(html, platform) {
  return html.match(new RegExp(`<div[^>]*data-platform-panel="${platform}"[^>]*>`))?.[0] ?? ''
}

test('uniApp platform tabs render both panels and mark the active one only', async () => {
  const component = loadComponent()
  const app = Vue.createSSRApp({ render: () => Vue.h(component, null, slots) })
  const html = await renderToString(app)

  assert.match(html, /id="uniapp-platform-tab-android"[^>]*aria-selected="true"/)
  assert.match(html, /id="uniapp-platform-tab-harmony"[^>]*aria-selected="false"/)
  assert.match(html, /aria-controls="uniapp-platform-panel-android"/)

  const androidPanel = panelTag(html, 'android')
  const harmonyPanel = panelTag(html, 'harmony')
  assert.match(androidPanel, /aria-labelledby="uniapp-platform-tab-android"/)
  assert.doesNotMatch(androidPanel, /\shidden(?=[\s>])/)
  assert.doesNotMatch(androidPanel, /\sinert(?=[\s>])/)

  assert.match(harmonyPanel, /aria-labelledby="uniapp-platform-tab-harmony"/)
  assert.match(harmonyPanel, /\shidden(?=[\s>])/)
  assert.match(harmonyPanel, /\sinert(?=[\s>])/)
  assert.match(harmonyPanel, /aria-hidden="true"/)

  // 两个平台都保留在 DOM 内，锚点与页内查找才能跨平台工作。
  assert.match(html, /ANDROID_SCREENSHOTS/)
  assert.match(html, /HARMONY_SCREENSHOTS/)
})

test('uniApp platform tabs only expose platforms that have a matching slot', async () => {
  const component = loadComponent()
  const app = Vue.createSSRApp({
    render: () => Vue.h(component, { platforms: 'android,ios' }, slots),
  })
  const html = await renderToString(app)

  assert.match(html, /uniapp-platform-tab-android/)
  assert.doesNotMatch(html, /uniapp-platform-tab-harmony/)
  assert.doesNotMatch(html, /uniapp-platform-tab-ios/)
})

test('uniApp platform tabs switch panels and support keyboard navigation', async () => {
  const component = loadComponent()
  const root = { type: 'root', props: {}, children: [], parent: null }
  const app = createTestRenderer().createApp({ render: () => Vue.h(component, null, slots) })
  app.mount(root)
  await Vue.nextTick()

  const buttons = findAll(root, node => node.type === 'button')
  const panels = () => findAll(root, node => node.props?.['data-platform-panel'])
  assert.equal(buttons.length, 2)

  assert.equal(panels()[0].props.hidden, false)
  assert.equal(panels()[1].props.hidden, true)
  assert.equal(panels()[1].props.inert, true)
  assert.equal(panels()[1].props['aria-hidden'], 'true')

  buttons[1].props.onClick()
  await Vue.nextTick()

  assert.equal(buttons[1].props['aria-selected'], true)
  assert.equal(panels()[0].props.hidden, true)
  assert.equal(panels()[1].props.hidden, false)
  assert.equal(panels()[1].props.inert, undefined)
  assert.equal(panels()[1].props['aria-hidden'], undefined)
  assert.match(textContent(root), /HARMONY_SCREENSHOTS/)

  const tablist = findAll(root, node => node.props?.role === 'tablist')[0]
  tablist.props.onKeydown({ key: 'Home', preventDefault() {} })
  await Vue.nextTick()
  assert.equal(buttons[0].props['aria-selected'], true)
  assert.equal(panels()[0].props.hidden, false)

  tablist.props.onKeydown({ key: 'End', preventDefault() {} })
  await Vue.nextTick()
  assert.equal(buttons[1].props['aria-selected'], true)

  tablist.props.onKeydown({ key: 'ArrowRight', preventDefault() {} })
  await Vue.nextTick()
  assert.equal(buttons[0].props['aria-selected'], true)
  assert.equal(buttons[0].props.focused, true)

  app.unmount()
})

test('uniApp platform tab styles preserve touch targets and reduced motion', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'uniapp-platform-tabs',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /\.uniapp-platform-tabs__tab(?:\[data-v-[^\]]+\])?:focus-visible\s*\{/)
  assert.match(code, /min-height:\s*44px/)
  assert.match(code, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(code, /\.uniapp-platform-tabs__panel\[hidden\](?:\[data-v-[^\]]+\])?\s*\{[^}]*display:\s*none/)
})

test('uniApp platform tabs leave image ratios and sizing to DocsImage', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'uniapp-platform-tabs',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.doesNotMatch(code, /--uniapp-screenshot-ratio/)
  assert.doesNotMatch(code, /aspect-ratio/)
  assert.doesNotMatch(code, /img/)
})
