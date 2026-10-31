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
})

test('locale navigation leaves repository links to the product-aware component', async () => {
  const config = await loadSiteConfig()

  for (const locale of [config.locales.root, config.locales.uniapp]) {
    assert.equal(locale.themeConfig.nav.some(item => item.text === 'GitHub'), false)
  }
})

test('portal-level navigation stays neutral: UIKit-internal entries stay out of the global nav', async () => {
  const config = await loadSiteConfig()

  assert.equal(config.locales.root.themeConfig.nav.some(item => item.text === 'API'), false)
  assert.deepEqual(
    config.locales.root.themeConfig.nav.map(item => item.text),
    ['首页', '社区', '解决方案'],
  )
})
