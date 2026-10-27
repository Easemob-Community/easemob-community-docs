import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

async function loadDocsContext() {
  const filename = '.vitepress/theme/docs-context.ts'
  const source = readFileSync(new URL(`../${filename}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

test('docs context identifies the product for each documentation tree', async () => {
  const { getProductKey } = await loadDocsContext()

  assert.equal(getProductKey('components/button.md'), 'im')
  assert.equal(getProductKey('uniapp/guide/components-basic.md'), 'uniapp')
  assert.equal(getProductKey('solutions/customer-service/index.md'), 'solutions')
})

test('docs context resolves the current section without producing one for home pages', async () => {
  const { getDocsSection } = await loadDocsContext()

  assert.deepEqual(getDocsSection('components/button.md'), { label: '组件', link: '/components/button' })
  assert.deepEqual(getDocsSection('uniapp/guide/components-basic.md'), { label: '组件参考', link: '/uniapp/guide/components' })
  assert.deepEqual(getDocsSection('uniapp/guide/api-types.md'), { label: 'API 与配置', link: '/uniapp/guide/api-kit' })
  assert.equal(getDocsSection('index.md'), undefined)
  assert.equal(getDocsSection('uniapp/index.md'), undefined)
})

test('product options expose every documentation tree with a real landing page', async () => {
  const { productOptions } = await loadDocsContext()

  assert.deepEqual(productOptions, [
    { key: 'im', label: '单群聊 UIKit', link: '/' },
    { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/' },
    { key: 'solutions', label: '解决方案', link: '/solutions/' },
  ])
})
