import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

async function loadSidebarConfig() {
  const filename = '.vitepress/support/sidebar.ts'
  const source = readFileSync(new URL(`../${filename}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

test('sidebar groups become collapsible without changing links or mutating source manifests', async () => {
  const { withCollapsibleGroups } = await loadSidebarConfig()
  const source = {
    '/guide/': [
      {
        text: '开始',
        items: [
          { text: '快速开始', link: '/guide/quickstart' },
          { text: '进阶', items: [{ text: '配置', link: '/guide/config' }] },
        ],
      },
    ],
  }
  const snapshot = structuredClone(source)

  const result = withCollapsibleGroups(source)

  assert.equal(result['/guide/'][0].collapsed, true)
  assert.equal(result['/guide/'][0].items[1].collapsed, true)
  assert.equal(result['/guide/'][0].items[0].link, '/guide/quickstart')
  assert.equal(result['/guide/'][0].items[1].items[0].link, '/guide/config')
  assert.deepEqual(source, snapshot)
})

test('sidebar arrays preserve their order while every group gains collapsed state', async () => {
  const { withCollapsibleGroups } = await loadSidebarConfig()
  const source = [
    { text: 'Provider', link: '/components/provider' },
    { text: '基础组件', collapsed: false, items: [{ text: 'Button', link: '/components/button' }] },
  ]

  const result = withCollapsibleGroups(source)

  assert.equal(result[0].link, '/components/provider')
  assert.equal(result[1].collapsed, true)
  assert.deepEqual(result.map(item => item.text), ['Provider', '基础组件'])
})
