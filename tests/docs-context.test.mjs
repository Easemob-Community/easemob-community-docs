import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import { uniappGuideGroupOrder } from '../.vitepress/support/uniapp-docs-ia.mjs'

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
  assert.equal(getProductKey('source.md'), 'portal')
  assert.equal(getProductKey('components/button.md'), 'im')
  assert.equal(getProductKey('vue/index.md'), 'im')
  assert.equal(getProductKey('uniapp/guide/components-basic.md'), 'uniapp')
  assert.equal(getProductKey('callkit/index.md'), 'callkit')
  assert.equal(getProductKey('callkit/guide/quickstart.md'), 'callkit')
  assert.equal(getProductKey('callkit/components/provider.md'), 'callkit')
  assert.equal(getProductKey('callkit/api/index.md'), 'callkit')
  assert.equal(getProductKey('solutions/customer-service/index.md'), 'solutions')
})

test('docs context resolves the current section without producing one for home pages', async () => {
  const { getDocsSection } = await loadDocsContext()

  assert.deepEqual(getDocsSection('components/button.md'), { label: '组件', link: '/components/button' })
  assert.deepEqual(getDocsSection('api/index.md'), { label: 'API', link: '/api/' })
  assert.deepEqual(getDocsSection('uniapp/guide/components-basic.md'), { label: '组件', link: '/uniapp/guide/components', sidebarGroups: ['组件'] })
  assert.deepEqual(getDocsSection('uniapp/api/index.md'), { label: 'API', link: '/uniapp/api/', sidebarGroups: ['API 与配置'] })
  assert.deepEqual(getDocsSection('uniapp/api/kit-messages.md'), { label: 'API', link: '/uniapp/api/', sidebarGroups: ['API 与配置'] })
  assert.deepEqual(getDocsSection('uniapp/guide/api-types.md'), { label: 'API', link: '/uniapp/api/', sidebarGroups: ['API 与配置'] })
  assert.deepEqual(
    getDocsSection('uniapp/guide/screenshots.md'),
    { label: '指南', link: '/uniapp/guide/quickstart', sidebarGroups: ['开始', '功能指南', 'AI 接入 Skills', '设计系统', '平台适配', '更新日志'] },
  )
  assert.equal(getDocsSection('uniapp/guide/agent-skills.md').label, '指南')
  assert.equal(getDocsSection('uniapp/guide/skills-integration.md').label, '指南')
  assert.equal(getDocsSection('uniapp/guide/changelog.md').label, '指南')
  assert.equal(getDocsSection('index.md'), undefined)
  assert.equal(getDocsSection('uniapp/index.md'), undefined)
  assert.equal(getDocsSection('callkit/index.md'), undefined)
  assert.deepEqual(
    getDocsSection('callkit/guide/quickstart.md'),
    { label: '指南', link: '/callkit/guide/quickstart' },
  )
  assert.deepEqual(
    getDocsSection('callkit/components/provider.md'),
    { label: '组件', link: '/callkit/components/provider' },
  )
  assert.deepEqual(
    getDocsSection('callkit/api/index.md'),
    { label: 'API', link: '/callkit/api/' },
  )
})

test('every uniApp page lands in exactly one of the four categories', async () => {
  const { getDocsSection } = await loadDocsContext()

  const pages = [
    'quickstart', 'concepts', 'agent-skills', 'skills-integration', 'skills-conversation-chat',
    'skills-contacts-groups', 'skills-business-extension', 'skills-ai-stream', 'skills-theme-i18n',
    'skills-mp-subpackage', 'skills-troubleshooting', 'pages-conversation', 'pages-chat',
    'pages-chat-info', 'pages-contacts', 'pages-groups', 'components', 'components-basic',
    'components-conversation', 'components-chat', 'components-contact', 'api-kit', 'api-types',
    'config', 'messaging', 'theme-i18n', 'design-tokens', 'styling', 'platform', 'faq',
    'multi-scenario', 'ai-stream', 'weapp-sdk-subpackage', 'on-demand', 'harmony-realdevice-run',
    'screenshots', 'demo', 'changelog',
  ]

  for (const page of pages) {
    const section = getDocsSection(`uniapp/guide/${page}.md`)
    assert.ok(section, `uniapp/guide/${page}.md 必须归属一个分类`)
    assert.ok(['指南', '页面', '组件', 'API'].includes(section.label), `${page} 落到了未知分类 ${section.label}`)
  }

  for (const page of ['index', 'components', 'composables', 'utils', 'kit-messages'])
    assert.equal(getDocsSection(`uniapp/api/${page}.md`).label, 'API')
})

test('docs section navigation shares ordered categories across products', async () => {
  const { getDocsSectionNav, getDocsSection } = await loadDocsContext()

  assert.deepEqual(getDocsSectionNav('guide/quickstart.md').map(item => item.label), ['指南', '组件', 'API'])
  assert.deepEqual(getDocsSectionNav('api/index.md').map(item => item.label), ['指南', '组件', 'API'])
  assert.deepEqual(
    getDocsSectionNav('uniapp/guide/components-basic.md').map(item => item.label),
    ['指南', '页面', '组件', 'API'],
  )
  assert.deepEqual(
    getDocsSectionNav('uniapp/guide/quickstart.md').map(item => item.label),
    ['指南', '页面', '组件', 'API'],
  )
  assert.deepEqual(
    getDocsSectionNav('solutions/customer-service/index.md').map(item => item.label),
    ['总览', '智能客服', '商家多角色会话', '直播方案'],
  )
  assert.deepEqual(
    getDocsSectionNav('callkit/guide/quickstart.md').map(item => item.label),
    ['指南', '组件', 'API'],
  )
  assert.deepEqual(getDocsSectionNav('index.md'), [])
  assert.deepEqual(getDocsSectionNav('vue/index.md'), [])
  assert.deepEqual(getDocsSectionNav('uniapp/index.md'), [])
  assert.deepEqual(getDocsSectionNav('callkit/index.md'), [])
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
    { key: 'callkit', label: '音视频 CallKit', link: '/callkit/', icon: 'video', description: 'Vue 3 与 uni-app / uni-app x 音视频通话组件与插件' },
    { key: 'solutions', label: '解决方案', link: '/solutions/', icon: 'package', description: '面向真实业务场景的技术方案' },
  ])
})

test('repository links follow the current documentation product', async () => {
  const { getProductRepository, productRepositories } = await loadDocsContext()

  assert.deepEqual(Object.keys(productRepositories), ['portal', 'im', 'uniapp', 'callkit', 'solutions'])
  assert.equal(getProductRepository('index.md'), 'https://github.com/Easemob-Community/easemob-community-docs')
  assert.equal(getProductRepository('solutions/index.md'), 'https://github.com/Easemob-Community/easemob-community-docs')
  assert.equal(getProductRepository('vue/index.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('guide/quickstart.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('components/button.md'), 'https://github.com/Easemob-Community/easemob-uikit-vue')
  assert.equal(getProductRepository('uniapp/index.md'), 'https://github.com/Easemob-Community/easemob-uikit-uniapp')
  assert.equal(getProductRepository('uniapp/guide/quickstart.md'), 'https://github.com/Easemob-Community/easemob-uikit-uniapp')
  assert.equal(getProductRepository('callkit/index.md'), 'https://github.com/Easemob-Community/easemob-uikit-callkit')
  assert.equal(getProductRepository('callkit/guide/quickstart.md'), 'https://github.com/Easemob-Community/easemob-uikit-callkit')
})

test('uniApp categories only reference sidebar groups the shell actually renders', async () => {
  const { getDocsSection } = await loadDocsContext()

  for (const page of ['uniapp/guide/quickstart.md', 'uniapp/guide/pages-chat.md', 'uniapp/guide/components.md', 'uniapp/api/index.md']) {
    const section = getDocsSection(page)
    assert.ok(section.sidebarGroups?.length, `${page} 必须声明 sidebarGroups`)
    for (const label of section.sidebarGroups)
      assert.ok(uniappGuideGroupOrder.includes(label), `${page} 引用了未登记的分组「${label}」`)
  }
})
