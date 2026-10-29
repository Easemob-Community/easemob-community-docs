import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compileScript, compileStyle, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const filename = '.vitepress/components/DocsImage.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

function readDescriptor() {
  assert.equal(existsSync(fileUrl), true, 'DocsImage component should exist')
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

function loadComponent() {
  const descriptor = readDescriptor()
  const script = compileScript(descriptor, { id: 'docs-image', inlineTemplate: true })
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

async function render(props) {
  const component = loadComponent()
  const app = Vue.createSSRApp({ render: () => Vue.h(component, props) })
  return renderToString(app)
}

function createTestRenderer(imageState = {}) {
  const remove = node => {
    if (!node.parent) return
    const index = node.parent.children.indexOf(node)
    if (index >= 0) node.parent.children.splice(index, 1)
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
      if (index >= 0) parent.children.splice(index, 0, child)
      else parent.children.push(child)
    },
    remove,
    createElement(type) {
      return { type, props: {}, children: [], parent: null, ...(type === 'img' ? imageState : {}) }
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

test('DocsImage reserves the supplied intrinsic ratio during SSR', async () => {
  const html = await render({ src: '/phone.webp', alt: '手机截图', width: 750, height: 1625 })

  assert.match(html, /--docs-image-ratio:\s*750\s*\/\s*1625/)
  assert.match(html, /<img[^>]*src="\/phone.webp"/)
  assert.match(html, /<img[^>]*alt="手机截图"/)
  assert.match(html, /<img[^>]*width="750"/)
  assert.match(html, /<img[^>]*height="1625"/)
  assert.match(html, /<img[^>]*loading="lazy"/)
  assert.match(html, /<img[^>]*decoding="async"/)
  assert.doesNotMatch(html, /fetchpriority=/)
  assert.match(html, /docs-image--portrait/)
  assert.doesNotMatch(html, /naturalWidth/)
})

test('DocsImage keeps landscape media at content width', async () => {
  const html = await render({ src: '/compare.webp', alt: '双端对照', width: 1299, height: 1400 })

  assert.match(html, /--docs-image-ratio:\s*1299\s*\/\s*1400/)
  assert.match(html, /docs-image--landscape/)
  assert.doesNotMatch(html, /docs-image--portrait/)
})

test('DocsImage prioritizes an eager above-the-fold image', async () => {
  const html = await render({ src: '/hero.webp', alt: '首屏预览', width: 750, height: 256, eager: true })

  assert.match(html, /<img[^>]*loading="eager"/)
  assert.match(html, /<img[^>]*fetchpriority="high"/)
})

test('DocsImage reports load completion and failure without a broken image', async () => {
  const component = loadComponent()
  const root = { type: 'root', props: {}, children: [], parent: null }
  const app = createTestRenderer().createApp({
    render: () => Vue.h(component, { src: '/phone.webp', alt: '手机截图', width: 750, height: 1625 }),
  })
  app.mount(root)
  await Vue.nextTick()

  const wrapper = findAll(root, node => node.props?.class?.includes?.('docs-image'))[0]
  const image = findAll(root, node => node.type === 'img')[0]
  assert.equal(wrapper.props['aria-busy'], true)

  image.props.onLoad()
  await Vue.nextTick()
  assert.equal(wrapper.props['aria-busy'], false)
  assert.match(wrapper.props.class, /is-loaded/)

  image.props.onError()
  await Vue.nextTick()
  assert.equal(findAll(root, node => node.type === 'img').length, 0)
  assert.match(textContent(root), /图片加载失败：手机截图/)
  assert.equal(wrapper.props['aria-busy'], false)

  app.unmount()
})

test('DocsImage reconciles images that settled before hydration', async () => {
  const component = loadComponent()
  for (const scenario of [
    { naturalWidth: 750, status: 'is-loaded' },
    { naturalWidth: 0, status: 'is-error' },
  ]) {
    const root = { type: 'root', props: {}, children: [], parent: null }
    const app = createTestRenderer({ complete: true, naturalWidth: scenario.naturalWidth }).createApp({
      render: () => Vue.h(component, { src: '/cached.webp', alt: '缓存图片', width: 750, height: 1625 }),
    })
    app.mount(root)
    await Vue.nextTick()

    const wrapper = findAll(root, node => node.props?.class?.includes?.('docs-image'))[0]
    assert.equal(wrapper.props['aria-busy'], false)
    assert.match(wrapper.props.class, new RegExp(scenario.status))
    if (scenario.naturalWidth === 0)
      assert.match(textContent(root), /图片加载失败：缓存图片/)
    app.unmount()
  }
})

test('DocsImage styles preserve intrinsic ratios and responsive width limits', () => {
  const descriptor = readDescriptor()
  const { code, errors } = compileStyle({
    id: 'docs-image',
    filename,
    source: descriptor.styles[0].content,
    scoped: true,
  })

  assert.deepEqual(errors, [])
  assert.match(code, /aspect-ratio:\s*var\(--docs-image-ratio\)/)
  assert.match(code, /height:\s*auto/)
  assert.match(code, /max-width:\s*280px/)
  assert.match(code, /object-fit:\s*contain/)
  assert.doesNotMatch(code, /object-fit:\s*cover/)
  assert.doesNotMatch(code, /(?<!min-)height:\s*\d+px/)
  assert.match(code, /\.doc-table-wrapper \.docs-image/)
})

function intrinsicSize(path) {
  const data = readFileSync(path)
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
  }
  if (data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP') {
    const chunk = data.subarray(12, 16).toString()
    if (chunk === 'VP8X') {
      const readUint24LE = offset => data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16)
      return { width: readUint24LE(24) + 1, height: readUint24LE(27) + 1 }
    }
    if (chunk === 'VP8L') {
      const bits = data.readUInt32LE(21)
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
    if (chunk === 'VP8 ') {
      return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff }
    }
  }
  throw new Error(`Unsupported image format: ${path}`)
}

test('all public uniApp images use DocsImage with their exact intrinsic dimensions', async () => {
  const { dirname, resolve } = await import('node:path')
  const { pathToFileURL } = await import('node:url')
  const { resolveSourceRoots } = await import('../scripts/sync-content.mjs')
  const sourceRoot = resolveSourceRoots().uniapp
  const manifestUrl = pathToFileURL(resolve(sourceRoot, 'docs/docs.manifest.mjs')).href
  const { pages } = await import(manifestUrl)
  let imageCount = 0

  for (const page of pages) {
    if (!page.source.endsWith('.md')) continue
    const path = resolve(sourceRoot, page.source)
    const markdown = readFileSync(path, 'utf8')
    assert.doesNotMatch(markdown, /!\[[^\]]*\]\([^)]*\)/, `${page.source} contains a Markdown image`)

    for (const match of markdown.matchAll(/<DocsImage\s+([^>]*?)\s*\/>/g)) {
      const attributes = Object.fromEntries(
        [...match[1].matchAll(/([:\w-]+)="([^"]*)"/g)].map(attribute => [attribute[1], attribute[2]]),
      )
      const src = attributes.src
      const resource = src?.startsWith('/uniapp/guide/assets/')
        ? resolve(sourceRoot, 'docs/assets', src.slice('/uniapp/guide/assets/'.length))
        : resolve(dirname(path), src || '')
      assert.ok(src, `${page.source} has a DocsImage without src`)
      assert.ok(attributes.alt, `${page.source} has a DocsImage without alt: ${src}`)
      assert.equal(existsSync(resource), true, `${page.source} references a missing image: ${src}`)
      assert.deepEqual(
        { width: Number(attributes[':width']), height: Number(attributes[':height']) },
        intrinsicSize(resource),
        `${page.source} has incorrect dimensions for ${src}`,
      )
      imageCount += 1
    }
  }

  assert.equal(imageCount, 57, 'all 57 public uniApp image references should be migrated')
})
