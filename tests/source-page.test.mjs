import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = relativePath => readFileSync(new URL(relativePath, root), 'utf8')

test('source page ships only the UIKit and CallKit source entries, not demo entries', () => {
  const page = read('source.md')
  for (const source of ['vue-im', 'uniappx', 'uniappx-chat-only', 'callkit-vue3', 'callkit-uniappx', 'callkit-uniapp'])
    assert.ok(page.includes(`source="${source}"`), `source.md must include ${source}`)

  assert.ok(!page.includes('vue3-demo'), 'demo links must stay in the demo documentation')
  assert.ok(page.includes('{#vue-im}'), 'Vue UIKit anchor is required')
  assert.ok(page.includes('{#uniappx}'), 'uniappX anchor is required')
  assert.ok(page.includes('{#uniappx-chat-only}'), 'chat-only anchor is required')
  assert.ok(page.includes('{#callkit}'), 'CallKit anchor is required')
  assert.ok(page.includes('{#callkit-vue3}'), 'CallKit Vue 3 anchor is required')
  assert.ok(page.includes('{#callkit-uniappx}'), 'CallKit uni-app X anchor is required')
  assert.ok(page.includes('{#callkit-uniapp}'), 'CallKit uni-app anchor is required')
})

test('uniappX source links to the DCloud plugin market', () => {
  const page = read('source.md')
  assert.ok(
    page.includes('market="https://ext.dcloud.net.cn/plugin?id=30940"'),
    'uniappX entry must expose the plugin market import link',
  )
  assert.ok(
    page.includes('market="https://ext.dcloud.net.cn/plugin?id=31215"'),
    'em-callkit-app-x entry must expose plugin market id 31215',
  )
  assert.ok(
    page.includes('market="https://ext.dcloud.net.cn/plugin?id=31217"'),
    'em-callkit-app entry must expose plugin market id 31217',
  )
  assert.ok(page.includes('{#uniappx-market}'), 'plugin market hint needs an anchor')

  const component = read('.vitepress/theme/components/SourceDownload.vue')
  assert.ok(component.includes('market?: string'), 'SourceDownload must accept a market link')
  assert.ok(component.includes(':data-track="`source-${source}-market`"'), 'market button needs data-track')
  assert.ok(component.includes(':id="`source-${source}-market`"'), 'market button needs a stable id')
})

test('source buttons expose stable selectors for Baidu tracking', () => {
  const component = read('.vitepress/theme/components/SourceDownload.vue')

  assert.ok(component.includes(':id="`source-${source}-btn`"'), 'primary button needs a stable id')
  assert.ok(component.includes(':data-track="`source-${source}`"'), 'primary button needs data-track')
  assert.ok(component.includes(':data-track="`source-${source}-mirror`"'), 'mirror button needs data-track')
  assert.ok(component.includes(':data-track="`source-${source}-copy`"'), 'copy button needs data-track')

  const theme = read('.vitepress/theme/index.ts')
  assert.ok(theme.includes("app.component('SourceDownload'"), 'SourceDownload must be registered globally')
})
