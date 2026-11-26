import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import {
  buildUniappGuideSidebar,
  uniappGuideGroupOrder,
} from '../.vitepress/support/uniapp-docs-ia.mjs'

// 与 ../easemob-uikit-uniapp/docs/docs.manifest.mjs 派生出的 9 个源分组同形
const fixture = [
  { text: '开始', items: [
    { text: '快速开始', link: '/uniapp/guide/quickstart' },
    { text: '核心概念与架构', link: '/uniapp/guide/concepts' },
  ] },
  { text: 'AI 接入 Skills', items: [
    { text: 'Skills 总览', link: '/uniapp/guide/agent-skills' },
    { text: '接入排错', link: '/uniapp/guide/skills-troubleshooting' },
  ] },
  { text: '页面指南', items: [
    { text: '会话列表页', link: '/uniapp/guide/pages-conversation' },
  ] },
  { text: '组件参考', items: [
    { text: '组件总览', link: '/uniapp/guide/components' },
  ] },
  { text: 'API 与配置', items: [
    { text: 'API 总览', link: '/uniapp/api/' },
    { text: '配置参考', link: '/uniapp/guide/config' },
  ] },
  { text: '设计与运行', items: [
    { text: '主题与国际化', link: '/uniapp/guide/theme-i18n' },
    { text: '平台能力与差异', link: '/uniapp/guide/platform' },
    { text: '常见问题', link: '/uniapp/guide/faq' },
  ] },
  { text: '进阶接入', items: [
    { text: '多场景接入', link: '/uniapp/guide/multi-scenario' },
  ] },
  { text: '界面参考', items: [
    { text: '界面截图', link: '/uniapp/guide/screenshots' },
  ] },
  { text: '示例与版本', items: [
    { text: '示例工程', link: '/uniapp/guide/demo' },
    { text: '更新日志', link: '/uniapp/guide/changelog' },
  ] },
]

function flatten(sidebar) {
  return sidebar.flatMap(group => group.items)
}

function assertLinksPreserved(source, result) {
  const before = source.flatMap(group => group.items).map(item => item.link).sort()
  const after = flatten(result).map(item => item.link).sort()
  assert.deepEqual(after, before, '重塑分组不能丢页或复制页面')
}

test('uniApp guide groups mirror the Vue taxonomy and surface the changelog', () => {
  const sidebar = buildUniappGuideSidebar(fixture)

  assert.deepEqual(sidebar.map(group => group.text), [
    '开始',
    '功能指南',
    'AI 接入 Skills',
    '设计系统',
    '平台适配',
    '页面',
    '组件',
    'API 与配置',
    '更新日志',
  ])
  assertLinksPreserved(fixture, sidebar)

  const groupOf = link => sidebar.find(group => group.items.some(item => item.link === link)).text
  assert.equal(groupOf('/uniapp/guide/multi-scenario'), '功能指南')
  assert.equal(groupOf('/uniapp/guide/demo'), '功能指南')
  assert.equal(groupOf('/uniapp/guide/platform'), '平台适配')
  assert.equal(groupOf('/uniapp/guide/faq'), '平台适配')
  assert.equal(groupOf('/uniapp/guide/screenshots'), '设计系统')
  assert.equal(groupOf('/uniapp/guide/changelog'), '更新日志')

  const changelog = sidebar.at(-1)
  assert.deepEqual(changelog.items, [{ text: '查看更新日志', link: '/uniapp/guide/changelog' }])
})

test('uniApp sidebar keeps the declared group order stable', () => {
  const sidebar = buildUniappGuideSidebar(fixture)
  const order = uniappGuideGroupOrder.filter(text => sidebar.some(group => group.text === text))

  assert.deepEqual(sidebar.map(group => group.text), order)
})

test('an unregistered source group fails loudly instead of dropping pages', () => {
  assert.throws(
    () => buildUniappGuideSidebar([{ text: '新分组', items: [{ text: '新页面', link: '/uniapp/guide/new' }] }]),
    /未登记站壳信息架构/,
  )
  assert.throws(() => buildUniappGuideSidebar([]), /empty/)
})

test('the live uniApp manifest rebuilds without losing a single page', async (t) => {
  const manifestUrl = pathToFileURL(resolve(process.cwd(), '../easemob-uikit-uniapp/docs/docs.manifest.mjs'))
  if (!existsSync(manifestUrl)) {
    t.skip('uniApp 源仓库不在同级目录')
    return
  }

  const { default: manifest } = await import(manifestUrl.href)
  const source = manifest.locale.themeConfig.sidebar['/uniapp/guide/']
  const sidebar = buildUniappGuideSidebar(source)

  assert.equal(sidebar.length, uniappGuideGroupOrder.length)
  assertLinksPreserved(source, sidebar)
  assert.deepEqual(
    sidebar.find(group => group.text === '更新日志').items,
    [{ text: '查看更新日志', link: '/uniapp/guide/changelog' }],
  )
})
