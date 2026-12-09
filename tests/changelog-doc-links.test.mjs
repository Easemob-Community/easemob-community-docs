import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  applyChangelogDocLinks,
  assertChangelogDocLinks,
  collectHeadingAnchors,
  collectPageAnchors,
  hasGeneratedChangelogFragments,
  linkifyChangelogHighlights,
  slugifyHeading,
} from '../scripts/changelog-doc-links.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'changelog-links-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('slugify matches the anchors VitePress generates for CJK headings', () => {
  assert.equal(slugifyHeading('群组 @提及与 @所有人'), '群组-提及与-所有人')
  assert.equal(slugifyHeading('H5 媒体选择与外部接管'), 'h5-媒体选择与外部接管')
  assert.equal(slugifyHeading('PC simple 多行输入自适应'), 'pc-simple-多行输入自适应')
  assert.equal(slugifyHeading('单聊发送校验好友关系（enableContactRelationshipCheck）'), '单聊发送校验好友关系-enablecontactrelationshipcheck')
  assert.equal(slugifyHeading('1. 整块接管 `#drawer`'), '_1-整块接管-drawer')
})

test('heading anchors skip fenced code, honor explicit ids and dedupe repeats', () => {
  const anchors = collectHeadingAnchors([
    '# 标题',
    '## props',
    '## props',
    '```md',
    '## 代码里的标题',
    '```',
    '### 手写锚点 {#config-input}',
    '### `code` 标题',
  ].join('\n'))

  assert.deepEqual([...anchors], [
    '标题',
    'props',
    'props-1',
    'config-input',
    'code-标题',
  ])
})

test('page anchors include fragments pulled in with @include', (t) => {
  const dir = fixture(t)
  mkdirSync(join(dir, 'gen'), { recursive: true })
  writeFileSync(join(dir, 'gen/api.md'), '#### config.input {#config-input}\n')
  const page = join(dir, 'chat-container.md')
  writeFileSync(page, '# 聊天模块\n\n## H5 媒体选择与外部接管\n\n<!-- @include: ./gen/api.md -->\n')

  assert.deepEqual([...collectPageAnchors(page)], [
    '聊天模块',
    'h5-媒体选择与外部接管',
    'config-input',
  ])
})

test('only bullets whose bold title is mapped become links and re-running is stable', () => {
  const markdown = [
    '- **H5 媒体选择接管**：新增外部选择器。',
    '- **未收录的标题**：保持纯文本。',
    '- 没有加粗前缀的条目：保持原样。',
    '- **群组 @提及**：支持 @所有人。',
  ].join('\n')

  const links = [
    { title: 'H5 媒体选择接管', to: '/components/chat-container#h5-媒体选择与外部接管' },
    { title: '群组 @提及', to: '/components/chat-container#群组-提及与-所有人' },
  ]
  const linked = linkifyChangelogHighlights(markdown, links)

  assert.equal(linked, [
    '- **[H5 媒体选择接管](/components/chat-container#h5-媒体选择与外部接管)**：新增外部选择器。',
    '- **未收录的标题**：保持纯文本。',
    '- 没有加粗前缀的条目：保持原样。',
    '- **[群组 @提及](/components/chat-container#群组-提及与-所有人)**：支持 @所有人。',
  ].join('\n'))
  assert.equal(linkifyChangelogHighlights(linked, links), linked)
})

test('link application and validation catch missing pages, anchors and titles', (t) => {
  const outDir = fixture(t)
  mkdirSync(join(outDir, '.vitepress/gen'), { recursive: true })
  mkdirSync(join(outDir, 'components'), { recursive: true })
  const changelogFile = join(outDir, '.vitepress/gen/changelog-im.md')
  const targetFile = join(outDir, 'components/chat-container.md')

  const mapping = {
    '@easemob-community/uikit-im': [
      { title: '群组 @提及', to: '/components/chat-container#群组-提及与-所有人' },
    ],
  }

  writeFileSync(targetFile, '# 聊天模块\n\n## 群组 @提及与 @所有人\n')
  writeFileSync(changelogFile, '## @easemob-community/uikit-im 3.15.0 (2026-12-07)\n\n### 新增\n\n- **群组 @提及**：支持 @所有人。\n')

  // 应用前：校验会指出链接尚未写入
  assert.throws(
    () => assertChangelogDocLinks(outDir, mapping),
    /更新日志未写入链接「群组 @提及」/,
  )

  applyChangelogDocLinks(outDir, mapping)
  assert.match(
    readFileSync(changelogFile, 'utf8'),
    /- \*\*\[群组 @提及\]\(\/components\/chat-container#群组-提及与-所有人\)\*\*/,
  )
  assert.doesNotThrow(() => assertChangelogDocLinks(outDir, mapping))

  // 标题被重写：映射失效
  writeFileSync(changelogFile, '## @easemob-community/uikit-im 3.15.0 (2026-12-07)\n\n### 新增\n\n- **群组提及**：支持 @所有人。\n')
  assert.throws(
    () => assertChangelogDocLinks(outDir, mapping),
    /更新日志已无标题「群组 @提及」/,
  )

  // 文档标题改动：锚点失效
  writeFileSync(changelogFile, '## @easemob-community/uikit-im 3.15.0 (2026-12-07)\n\n### 新增\n\n- **[群组 @提及](/components/chat-container#群组-提及与-所有人)**：支持 @所有人。\n')
  writeFileSync(targetFile, '# 聊天模块\n\n## 群聊 @提及\n')
  assert.throws(
    () => assertChangelogDocLinks(outDir, mapping),
    /目标页面没有锚点 #群组-提及与-所有人/,
  )
})

test('only content roots expose generated changelog fragments', t => {
  const outDir = fixture(t)
  assert.equal(hasGeneratedChangelogFragments(outDir), false)

  // 产物目录：只有渲染后的 HTML，没有 .vitepress/gen
  const distDir = join(outDir, '.vitepress', 'dist')
  mkdirSync(distDir, { recursive: true })
  writeFileSync(join(distDir, 'index.html'), '<html></html>')
  assert.equal(hasGeneratedChangelogFragments(outDir), false)

  // 内容根目录：split-changelog 生成的片段就位
  mkdirSync(join(outDir, '.vitepress', 'gen'), { recursive: true })
  assert.equal(hasGeneratedChangelogFragments(outDir), true)
})
