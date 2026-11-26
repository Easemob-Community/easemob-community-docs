import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const filename = '.vitepress/theme/docs-navigation.ts'
const source = readFileSync(new URL(`../${filename}`, import.meta.url), 'utf8')

const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { isNavItemActive } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)

const communityGroup = {
  text: '社区',
  items: [
    { text: '热门文章', link: '/community.html#community-portal-articles', activeMatch: '/community' },
    { text: '视频教程', link: '/community.html#community-portal-videos', activeMatch: '/community' },
    { text: '开源项目', link: '/community.html#community-portal-projects', activeMatch: '/community' },
  ],
}

function communityContext(overrides = {}) {
  return { relativePath: 'community.md', routePath: '/community.html', hash: '', ...overrides }
}

test('community group is active on the community page while its anchor children stay inactive', () => {
  const context = communityContext()

  assert.equal(isNavItemActive(communityGroup, context), true)
  for (const child of communityGroup.items)
    assert.equal(isNavItemActive(child, context), false, `${child.text} 不应在没有对应 hash 时高亮`)
})

test('only the matching anchor child is active when the page hash points at it', () => {
  const context = communityContext({ hash: '#community-portal-videos' })

  assert.equal(isNavItemActive(communityGroup, context), true)
  assert.equal(isNavItemActive(communityGroup.items[0], context), false)
  assert.equal(isNavItemActive(communityGroup.items[1], context), true)
  assert.equal(isNavItemActive(communityGroup.items[2], context), false)
})

test('a child activeMatch alone keeps the parent group active without highlighting the child', () => {
  const context = { relativePath: 'other.md', routePath: '/community.html', hash: '' }

  assert.equal(isNavItemActive(communityGroup, context), true)
  for (const child of communityGroup.items)
    assert.equal(isNavItemActive(child, context), false)
})

test('community group is inactive outside the community page', () => {
  const context = { relativePath: 'guide/quickstart.md', routePath: '/guide/quickstart', hash: '' }

  assert.equal(isNavItemActive(communityGroup, context), false)
  for (const child of communityGroup.items)
    assert.equal(isNavItemActive(child, context), false)
})

test('plain links and activeMatch links keep their existing behavior', () => {
  const home = { text: '首页', link: '/', activeMatch: '^/$' }
  assert.equal(isNavItemActive(home, { relativePath: 'index.md', routePath: '/', hash: '' }), true)
  assert.equal(isNavItemActive(home, { relativePath: 'community.md', routePath: '/community.html', hash: '' }), false)

  const api = { text: 'API', link: '/api/', activeMatch: '^/api/' }
  assert.equal(isNavItemActive(api, { relativePath: 'guide/quickstart.md', routePath: '/api/index.html', hash: '' }), true)
  assert.equal(isNavItemActive(api, { relativePath: 'guide/quickstart.md', routePath: '/guide/quickstart', hash: '' }), false)

  const solutions = { text: '解决方案', link: '/solutions/', activeMatch: '^/solutions/' }
  assert.equal(isNavItemActive(solutions, { relativePath: 'solutions/index.md', routePath: '/solutions/', hash: '' }), true)

  const plain = { text: '快速开始', link: '/guide/quickstart' }
  assert.equal(isNavItemActive(plain, { relativePath: 'guide/quickstart.md', routePath: '/guide/quickstart', hash: '' }), true)
  assert.equal(isNavItemActive(plain, { relativePath: 'guide/other.md', routePath: '/guide/other', hash: '' }), false)
})

test('anchor links match their hash only on the owning page', () => {
  const section = { text: '节', link: '/guide/page.html#section' }

  assert.equal(isNavItemActive(section, { relativePath: 'guide/page.md', routePath: '/guide/page.html', hash: '#section' }), true)
  assert.equal(isNavItemActive(section, { relativePath: 'guide/page.md', routePath: '/guide/page.html', hash: '' }), false)
  assert.equal(isNavItemActive(section, { relativePath: 'guide/other.md', routePath: '/guide/other.html', hash: '#section' }), false)
})

test('anchor hashes compare in their decoded form', () => {
  const section = { text: '中文锚点', link: '/guide/page.html#核心界面' }

  assert.equal(
    isNavItemActive(section, { relativePath: 'guide/page.md', routePath: '/guide/page.html', hash: '#%E6%A0%B8%E5%BF%83%E7%95%8C%E9%9D%A2' }),
    true,
  )
})
