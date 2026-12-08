import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { loadConfigFromFile } from 'vite'

async function loadSiteConfig() {
  const configFile = fileURLToPath(new URL('../.vitepress/config.ts', import.meta.url))
  const result = await loadConfigFromFile(
    { command: 'serve', mode: 'test' },
    configFile,
    process.cwd(),
  )
  assert.ok(result, 'VitePress config should load')
  return result.config
}

test('site branding presents the community documentation portal instead of one UIKit', async () => {
  const config = await loadSiteConfig()

  assert.equal(config.title, '环信开发者社区文档站')
  assert.equal(
    config.description,
    '环信开发者社区文档站，收录解决方案、社区代码生态插件、Vue UIKit 与 uni-app 技术文档。',
  )
  assert.equal(config.themeConfig.siteTitle, '环信开发者社区文档站')
  assert.equal(config.themeConfig.footer.message, '基于 VitePress 构建 · 环信开发者社区')
  assert.equal(
    config.themeConfig.footer.copyright,
    `Copyright © 2024-${new Date().getFullYear()} Easemob Community`,
  )
})

test('edit links create the missing community homepage and edit the Vue homepage', async () => {
  const config = await loadSiteConfig()
  const pattern = config.themeConfig.editLink.pattern

  assert.equal(
    pattern({ relativePath: 'index.md' }),
    'https://github.com/Easemob-Community/easemob-community-docs/new/main?filename=index.md',
  )
  assert.equal(
    pattern({ relativePath: 'vue/index.md' }),
    'https://github.com/Easemob-Community/easemob-uikit-vue/edit/main/apps/docs/index.md',
  )
  assert.equal(
    pattern({ relativePath: 'source.md' }),
    'https://github.com/Easemob-Community/easemob-community-docs/edit/main/source.md',
  )
})

test('locale navigation leaves repository links to the product-aware component', async () => {
  const config = await loadSiteConfig()

  for (const locale of [config.locales.root, config.locales.uniapp, config.locales.callkit]) {
    assert.equal(locale.themeConfig.nav.some(item => item.text === 'GitHub'), false)
  }
})

test('portal-level navigation stays neutral: UIKit-internal entries stay out of the global nav', async () => {
  const config = await loadSiteConfig()

  assert.equal(config.locales.root.themeConfig.nav.some(item => item.text === 'API'), false)
  assert.deepEqual(
    config.locales.root.themeConfig.nav.map(item => item.text),
    ['首页', '社区', '获取源码', '解决方案'],
  )
})

test('uniApp header drops the duplicated categories and promotes the changelog', async () => {
  const config = await loadSiteConfig()
  const nav = config.locales.uniapp.themeConfig.nav

  assert.deepEqual(nav.map(item => item.text), ['首页', '更新日志', '社区', '获取源码', '解决方案'])
  assert.equal(nav.find(item => item.text === '更新日志').link, '/uniapp/guide/changelog')
  for (const text of ['指南', '页面', '组件', 'API']) {
    assert.equal(nav.some(item => item.text === text), false, `${text} 已由分类条承担，不应在头部重复`)
  }
})

test('uniApp guide sidebar converges the nine manifest groups into the Vue taxonomy', async () => {
  const config = await loadSiteConfig()
  const groups = config.locales.uniapp.themeConfig.sidebar['/uniapp/guide/']

  assert.deepEqual(groups.map(group => group.text), [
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
  assert.deepEqual(groups.at(-1).items, [{ text: '查看更新日志', link: '/uniapp/guide/changelog' }])
})

test('callkit header shares the unified portal nav structure and promotes changelog', async () => {
  const config = await loadSiteConfig()
  const nav = config.locales.callkit.themeConfig.nav

  assert.deepEqual(nav.map(item => item.text), ['首页', '更新日志', '社区', '获取源码', '解决方案'])
  assert.equal(nav.find(item => item.text === '更新日志').link, '/callkit/guide/changelog')
})
