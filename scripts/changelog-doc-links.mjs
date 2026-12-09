/**
 * 更新日志「关键新增功能」→ 站内文档锚点。
 *
 * 根 CHANGELOG.md 是 npm / GitHub 与文档站共用的单一数据源，不能写入站内 URL；
 * 因此映射只在本仓库同步 `.content/` 时生效：命中映射的加粗小标题会被改写成
 * `**[标题](/路径#锚点)**`，让更新日志页上的高亮本身可点击跳转到对应文档。
 *
 * 新增一条跳转：在 CHANGELOG_DOC_LINKS 对应包下加 `{ title, to }`，
 * title 必须与 CHANGELOG.md 里 `- **标题**：` 的标题逐字一致，
 * to 使用站内路径（不带 `.html`）并以 `#锚点` 结尾。构建前的
 * `assertChangelogDocLinks` 会校验页面、锚点与标题是否都还存在，防止映射悄悄失效。
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

/** 单群聊 UIKit 的聊天模块文档承接了大部分近期新增功能。 */
const CHAT_CONTAINER = '/components/chat-container'

export const CHANGELOG_DOC_LINKS = {
  '@easemob-community/uikit-im': [
    // 3.16.0
    { title: 'H5 媒体选择接管', to: `${CHAT_CONTAINER}#h5-媒体选择与外部接管` },
    { title: '媒体选择会话安全', to: `${CHAT_CONTAINER}#h5-媒体选择与外部接管` },
    // 3.15.0
    { title: '群组 @提及', to: `${CHAT_CONTAINER}#群组-提及与-所有人` },
    { title: '@我指示器', to: `${CHAT_CONTAINER}#config-atmeindicator` },
    { title: 'simple 输入框自适应高度', to: `${CHAT_CONTAINER}#pc-simple-多行输入自适应` },
    { title: '通用下载策略', to: `${CHAT_CONTAINER}#下载接管与受限环境` },
    { title: '名片操作配置', to: `${CHAT_CONTAINER}#用户名片操作显隐` },
    { title: '群会话只读终态', to: `${CHAT_CONTAINER}#群终态与历史查看` },
    { title: '限制提示配置', to: `${CHAT_CONTAINER}#config-input-restriction` },
    { title: '单聊好友关系校验', to: '/components/provider#单聊发送校验好友关系-enablecontactrelationshipcheck' },
  ],
}

/** 包名 → 同步后的更新日志文件（与 apps/docs/scripts/split-changelog.mjs 的产物一致）。 */
const CHANGELOG_FILES = {
  '@easemob-community/uikit-im': '.vitepress/gen/changelog-im.md',
}

/**
 * 只有内容根目录（`.content`）才有构建期生成的 `.vitepress/gen` 片段；
 * 产物目录（`.content/.vitepress/dist`）只有渲染后的 HTML，无法再做标题与锚点校验。
 */
export function hasGeneratedChangelogFragments(outDir) {
  return existsSync(resolve(outDir, '.vitepress', 'gen'))
}

/**
 * 复刻 VitePress 的标题 slug 算法（`@mdit-vue/shared` 的 slugify），
 * 保证校验用锚点与构建产物里的 `id` 完全一致。
 */
export function slugifyHeading(text) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/[\u0000-\u001F]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

/** 只保留 markdown-it-anchor 计入标题文本的部分（text / code_inline）。 */
function headingTextForSlug(text) {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim()
}

/** 收集页面里所有标题锚点，处理重复标题的 `-1`、`-2` 后缀与手写 `{#id}`。 */
export function collectHeadingAnchors(markdown) {
  const anchors = new Set()
  const occurrences = new Map()
  let inFence = false

  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence)
      continue

    const heading = /^(#{1,6})\s+(.+?)\s*$/.exec(line)
    if (!heading)
      continue

    let text = heading[2]
    const explicit = /\s*\{#([^}]+)\}\s*$/.exec(text)
    if (explicit) {
      anchors.add(explicit[1])
      continue
    }

    const base = slugifyHeading(headingTextForSlug(text))
    const count = occurrences.get(base) ?? 0
    occurrences.set(base, count + 1)
    anchors.add(count === 0 ? base : `${base}-${count}`)
  }

  return anchors
}

const INCLUDE_RE = /<!--\s*@include:\s*(\S+)\s*-->/g

/**
 * 页面锚点 = 页面自身标题 + `<!-- @include: ... -->` 引入片段的标题。
 * 组件页的 ChatConfig API 表格来自 `.vitepress/gen/*.md`，锚点只存在于片段里。
 */
export function collectPageAnchors(file, visited = new Set()) {
  const absolute = resolve(file)
  if (visited.has(absolute))
    return new Set()
  visited.add(absolute)

  const markdown = readFileSync(absolute, 'utf8')
  const anchors = collectHeadingAnchors(markdown)
  for (const match of markdown.matchAll(INCLUDE_RE)) {
    const included = resolve(dirname(absolute), match[1])
    if (!existsSync(included))
      continue
    for (const anchor of collectPageAnchors(included, visited))
      anchors.add(anchor)
  }
  return anchors
}

/**
 * 把更新日志里命中映射的加粗标题改写为站内链接。
 * 只处理行首的 `- **标题**`，非标题开头的加粗与未命中映射的条目保持原样。
 */
export function linkifyChangelogHighlights(markdown, links) {
  const targets = new Map(links.map(link => [link.title, link.to]))
  return markdown.replace(/^- \*\*(.+?)\*\*/gm, (match, title) => {
    const to = targets.get(title)
    return to ? `- **[${title}](${to})**` : match
  })
}

/** 同步 `.content/` 之后调用：逐包把链接写回生成的更新日志。 */
export function applyChangelogDocLinks(outDir, mapping = CHANGELOG_DOC_LINKS) {
  for (const [pkg, links] of Object.entries(mapping)) {
    const file = resolve(outDir, CHANGELOG_FILES[pkg])
    if (!existsSync(file))
      continue

    const source = readFileSync(file, 'utf8')
    const linked = linkifyChangelogHighlights(source, links)
    if (linked !== source)
      writeFileSync(file, linked)
  }
}

function resolveTargetFile(outDir, path) {
  const direct = resolve(outDir, `.${path}.md`)
  if (existsSync(direct))
    return direct
  const index = resolve(outDir, `.${path}/index.md`)
  return existsSync(index) ? index : null
}

/**
 * 构建前校验：映射的标题仍在更新日志、链接已写入、目标页面与锚点都存在。
 * 任一条失真都直接失败，避免站点出现死链或跳转到错误位置。
 */
export function assertChangelogDocLinks(outDir, mapping = CHANGELOG_DOC_LINKS) {
  const problems = []

  for (const [pkg, links] of Object.entries(mapping)) {
    const changelogFile = resolve(outDir, CHANGELOG_FILES[pkg])
    if (!existsSync(changelogFile)) {
      problems.push(`缺少更新日志文件：${CHANGELOG_FILES[pkg]}`)
      continue
    }

    const changelog = readFileSync(changelogFile, 'utf8')
    for (const { title, to } of links) {
      const [path, hash] = to.split('#')
      if (!path.startsWith('/') || !hash) {
        problems.push(`链接需写成 /路径#锚点：${pkg} ${title} → ${to}`)
        continue
      }
      if (!changelog.includes(`- **${title}**`) && !changelog.includes(`- **[${title}](${to})**`))
        problems.push(`更新日志已无标题「${title}」，请同步映射：${CHANGELOG_FILES[pkg]}`)
      else if (!changelog.includes(`- **[${title}](${to})**`))
        problems.push(`更新日志未写入链接「${title}」，请确认同步流程调用了 applyChangelogDocLinks`)

      const targetFile = resolveTargetFile(outDir, path)
      if (!targetFile) {
        problems.push(`目标页面不存在：${to}`)
        continue
      }
      if (!collectPageAnchors(targetFile).has(hash))
        problems.push(`目标页面没有锚点 #${hash}：${to}`)
    }
  }

  if (problems.length)
    throw new Error(`更新日志文档链接校验失败：\n- ${problems.join('\n- ')}`)
}
