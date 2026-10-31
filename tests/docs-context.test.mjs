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

  assert.equal(getProductKey('index.md'), 'portal')
  assert.equal(getProductKey('components/button.md'), 'im')
  assert.equal(getProductKey('vue/index.md'), 'im')
  assert.equal(getProductKey('uniapp/guide/components-basic.md'), 'uniapp')
  assert.equal(getProductKey('solutions/customer-service/index.md'), 'solutions')
})

test('docs context resolves the current section without producing one for home pages', async () => {
  const { getDocsSection } = await loadDocsContext()

  assert.deepEqual(getDocsSection('components/button.md'), { label: '组件', link: '/components/button' })
  assert.deepEqual(getDocsSection('api/index.md'), { label: 'API', link: '/api/' })
  assert.deepEqual(getDocsSection('uniapp/guide/components-basic.md'), { label: '组件参考', link: '/uniapp/guide/components' })
  assert.deepEqual(getDocsSection('uniapp/api/index.md'), { label: 'API 与配置', link: '/uniapp/api/' })
  assert.deepEqual(getDocsSection('uniapp/api/kit-messages.md'), { label: 'API 与配置', link: '/uniapp/api/' })
  assert.deepEqual(getDocsSection('uniapp/guide/api-types.md'), { label: 'API 与配置', link: '/uniapp/api/' })
  assert.deepEqual(getDocsSection('uniapp/guide/screenshots.md'), { label: '界面参考', link: '/uniapp/guide/screenshots' })
  assert.deepEqual(getDocsSection('uniapp/guide/agent-skills.md'), { label: 'AI 接入 Skills', link: '/uniapp/guide/agent-skills' })
  assert.deepEqual(getDocsSection('uniapp/guide/skills-integration.md'), { label: 'AI 接入 Skills', link: '/uniapp/guide/agent-skills' })
  assert.equal(getDocsSection('index.md'), undefined)
  assert.equal(getDocsSection('uniapp/index.md'), undefined)
})

test('docs section navigation shares ordered categories across products', async () => {
  const { getDocsSectionNav, getDocsSection } = await loadDocsContext()

  assert.deepEqual(getDocsSectionNav('guide/quickstart.md').map(item => item.label), ['指南', '组件', 'API'])
  assert.deepEqual(getDocsSectionNav('api/index.md').map(item => item.label), ['指南', '组件', 'API'])
  assert.deepEqual(
    getDocsSectionNav('uniapp/guide/components-basic.md').map(item => item.label),
    ['开始', 'AI 接入 Skills', '页面指南', '组件参考', 'API 与配置', '设计与运行', '进阶接入', '示例与版本', '界面参考'],
  )
  assert.deepEqual(
    getDocsSectionNav('solutions/customer-service/index.md').map(item => item.label),
    ['总览', '智能客服', '商家多角色会话', '直播方案'],
  )
  assert.deepEqual(getDocsSectionNav('index.md'), [])
  assert.deepEqual(getDocsSectionNav('vue/index.md'), [])
  assert.deepEqual(getDocsSectionNav('uniapp/index.md'), [])
  assert.deepEqual(getDocsSection('solutions/index.md'), { label: '总览', link: '/solutions/', sidebarGroup: '解决方案总览' })
})

test('chatroom and unknown routes never inherit the single-chat IM navigation', async () => {
  const { getDocsSectionNav, getDocsSection } = await loadDocsContext()

  for (const path of ['chatroom/guide/quickstart.md', 'chatroom/components/chatroom-container.md', 'other/guide.md', '.vitepress/gen/button.md']) {
    assert.deepEqual(getDocsSectionNav(path), [], path)
    assert.equal(getDocsSection(path), undefined, path)
  }
})

test('product options expose every documentation tree with a real landing page', async () => {
  const { productOptions } = await loadDocsContext()

  assert.deepEqual(productOptions, [
    { key: 'portal', label: '社区首页', link: '/', icon: 'layers', description: '浏览环信开发者生态与社区方案' },
    { key: 'im', label: '单群聊 UIKit', link: '/vue/', icon: 'message', description: 'Vue 单群聊界面组件与接入指南' },
    { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/', icon: 'mobile', description: '跨平台移动应用组件与页面指南' },
    { key: 'solutions', label: '解决方案', link: '/solutions/', icon: 'package', description: '面向真实业务场景的技术方案' },
  ])
})

test('repository links follow the current documentation product', async () => {
  const { getProductRepository, productRepositories } = await loadDocsContext()

  assert.deepEqual(Object.keys(productRepositories), ['portal', 'im', 'uniapp', 'solutions'])
  assert.equal(getProductRepository('index.md'), 'https://github.com/Easemob-Community/easemob-community-docs')
  assert.equal(getProductRepository('solutions/index.md'), 'https://github.com/Easemob-Community/easemob-community-docs')
  assert.equal(getProductRepository('vue/index.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('guide/quickstart.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('components/button.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('uniapp/index.md'), 'https://github.com/Easemob-Community/easemob-uikit-uniapp')
  assert.equal(getProductRepository('uniapp/guide/quickstart.md'), 'https://github.com/Easemob-Community/easemob-uikit-uniapp')
})
