import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const filename = '.vitepress/components/UniAppPlatformTabs.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  assert.equal(existsSync(fileUrl), true, 'uniApp platform tabs component should exist')
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

function loadComponent() {
  const descriptor = readDescriptor()
  const script = compileScript(descriptor, { id: 'uniapp-platform-tabs', inlineTemplate: true })
  const source = script.content
    .replace(/import\s*\{([^}]+)\}\s*from\s*['"]vue['"]/g, (_, names) => {
      const bindings = names.replace(/(\w+)\s+as\s+(\w+)/g, '$1: $2')
      return `const {${bindings}} = Vue`
    })
    .replace('export default', 'return')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return new Function('Vue', outputText)(Vue)
}

const slots = {
  android: () => Vue.h('p', 'ANDROID_SCREENSHOTS'),
  harmony: () => Vue.h('p', 'HARMONY_SCREENSHOTS'),
}

function createTestRenderer() {
  const remove = node => {
    if (!node.parent) return
    const index = node.parent.children.indexOf(node)
    if (index >= 0) node.parent.children.splice(index, 1)
    node.parent = null
  }
  const renderer = Vue.createRenderer({
    patchProp(element, key, previousValue, nextValue) {
      element.props[key] = nextValue
    },
    insert(child, parent, anchor = null) {
      remove(child)
      child.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      if (index >= 0) parent.children.splice(index, 0, child)
      else parent.children.push(child)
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
      if (!node.parent) return null
      const index = node.parent.children.indexOf(node)
      return node.parent.children[index + 1] ?? null
    },
    querySelector: () => null,
  })
  return renderer
}

function findAll(node, predicate, matches = []) {
  if (predicate(node)) matches.push(node)
  for (const child of node.children ?? []) findAll(child, predicate, matches)
  return matches
}

function textContent(node) {
  if (node.type === 'text') return node.text
  return (node.children ?? []).map(textContent).join('')
}

test('uniApp platform tabs default to Android and render only its panel', async () => {
  const component = loadComponent()
  const app = Vue.createSSRApp({ render: () => Vue.h(component, null, slots) })
  const html = await renderToString(app)

  assert.match(html, /id="uniapp-platform-tab-android"[^>]*aria-selected="true"/)
  assert.match(html, /aria-controls="uniapp-platform-panel-android"/)
  assert.match(html, /id="uniapp-platform-panel-android"[^>]*aria-labelledby="uniapp-platform-tab-android"/)
  assert.match(html, /ANDROID_SCREENSHOTS/)
  assert.doesNotMatch(html, /HARMONY_SCREENSHOTS/)
})

test('uniApp platform tabs switch panels and support keyboard navigation', async () => {
  const component = loadComponent()
  const root = { type: 'root', props: {}, children: [], parent: null }
  const app = createTestRenderer().createApp({ render: () => Vue.h(component, null, slots) })
  app.mount(root)
  await Vue.nextTick()

  const buttons = findAll(root, node => node.type === 'button')
  assert.equal(buttons.length, 2)
  assert.match(textContent(root), /ANDROID_SCREENSHOTS/)

  buttons[1].props.onClick()
  await Vue.nextTick()
  assert.match(textContent(root), /HARMONY_SCREENSHOTS/)
  assert.doesNotMatch(textContent(root), /ANDROID_SCREENSHOTS/)
  assert.equal(buttons[1].props['aria-selected'], true)

  const tablist = findAll(root, node => node.props?.role === 'tablist')[0]
  tablist.props.onKeydown({ key: 'Home', preventDefault() {} })
  await Vue.nextTick()
  assert.equal(buttons[0].props['aria-selected'], true)
  assert.match(textContent(root), /ANDROID_SCREENSHOTS/)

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
