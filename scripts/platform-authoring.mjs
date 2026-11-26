import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { normalizePlatform } from '../.vitepress/support/platforms.mjs'

/**
 * 公开内容的平台/代码组书写校验。
 *
 * 只读取同步后的 Markdown，不改内容；错误格式固定为 `file:line message`，
 * 与现有构建门禁一致。当前规则刻意保持最小：
 * 1. <UniAppPlatformTabs> 必须在页面顶层、至少两个平台 slot、key 合法且与
 *    platforms 属性一致；
 * 2. ::: code-group 内的代码块必须带 [标题]，否则 VitePress 不生成标签页。
 */

const TABS_OPEN_RE = /^<UniAppPlatformTabs\b([^>]*)>/
const TABS_CLOSE_RE = /^<\/UniAppPlatformTabs>\s*$/
const TEMPLATE_SLOT_RE = /^<template\s+#([\w-]+)\s*>/
const PLATFORMS_ATTR_RE = /platforms\s*=\s*(?:"([^"]*)"|'([^']*)')/
const CODE_GROUP_OPEN_RE = /^:::\s*code-group\b/
const CONTAINER_CLOSE_RE = /^:::\s*$/
const CODE_FENCE_RE = /^```/
const FENCE_TITLE_RE = /\[[^\]]+\]/

function parsePlatformsAttribute(attributes) {
  const match = attributes.match(PLATFORMS_ATTR_RE)
  if (!match)
    return null

  const value = match[1] ?? match[2] ?? ''
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
}

function validateTabsBlock(tabs, push) {
  if (tabs.slots.length < 2)
    push(tabs.line, '平台块至少需要两个 <template #平台> 分支')

  const seen = new Set()
  for (const slot of tabs.slots) {
    const key = normalizePlatform(slot.key)
    if (!key) {
      push(slot.line, `未知平台 "${slot.key}"`)
      continue
    }
    if (seen.has(key))
      push(slot.line, `重复的平台 "${slot.key}"`)
    seen.add(key)
  }

  if (!tabs.platforms)
    return

  const declared = []
  for (const raw of tabs.platforms) {
    const key = normalizePlatform(raw)
    if (!key) {
      push(tabs.line, `未知平台 "${raw}"`)
      continue
    }
    if (!declared.includes(key))
      declared.push(key)
  }

  for (const key of declared) {
    if (!seen.has(key))
      push(tabs.line, `platforms 声明了缺失的 slot "${key}"`)
  }
  for (const key of seen) {
    if (!declared.includes(key))
      push(tabs.line, `slot "${key}" 未在 platforms 声明`)
  }
}

export function validatePlatformAuthoring(markdown, file = 'unknown') {
  const errors = []
  const lines = String(markdown ?? '').split(/\r?\n/)
  const push = (line, message) => errors.push(`${file}:${line} ${message}`)

  let tabs = null
  let codeGroup = null

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const trimmed = line.trim()
    const lineNo = index + 1

    if (codeGroup) {
      if (codeGroup.inFence) {
        if (CODE_FENCE_RE.test(trimmed))
          codeGroup.inFence = false
        continue
      }
      if (CODE_FENCE_RE.test(trimmed)) {
        codeGroup.inFence = true
        if (!FENCE_TITLE_RE.test(trimmed.slice(3)))
          push(lineNo, '::: code-group 内的代码块必须写 [标题]，否则不会生成标签页')
        continue
      }
      if (CONTAINER_CLOSE_RE.test(trimmed))
        codeGroup = null
      continue
    }

    if (tabs) {
      if (trimmed.startsWith('<UniAppPlatformTabs')) {
        push(lineNo, '平台块不能嵌套另一个平台块')
        continue
      }

      const slot = trimmed.match(TEMPLATE_SLOT_RE)
      if (slot) {
        if (line !== line.trimStart())
          push(lineNo, '平台块必须位于页面顶层，不能缩进在列表或引用中')
        tabs.slots.push({ key: slot[1], line: lineNo })
        continue
      }

      if (TABS_CLOSE_RE.test(trimmed)) {
        if (line !== line.trimStart())
          push(lineNo, '平台块必须位于页面顶层，不能缩进在列表或引用中')
        validateTabsBlock(tabs, push)
        tabs = null
      }
      continue
    }

    if (CODE_GROUP_OPEN_RE.test(trimmed)) {
      codeGroup = { line: lineNo, inFence: false }
      continue
    }

    const open = trimmed.match(TABS_OPEN_RE)
    if (open) {
      if (line !== line.trimStart())
        push(lineNo, '平台块必须位于页面顶层，不能缩进在列表或引用中')
      tabs = {
        line: lineNo,
        platforms: parsePlatformsAttribute(open[1]),
        slots: [],
      }
    }
  }

  if (tabs)
    push(tabs.line, '平台块未闭合，缺少 </UniAppPlatformTabs>')
  if (codeGroup)
    push(codeGroup.line, '::: code-group 未闭合，缺少 :::')

  return errors
}

function walkMarkdown(root, files = []) {
  for (const entry of readdirSync(root).sort()) {
    // 跳过依赖与点目录（.content/.vitepress 等），根目录由调用方显式传入。
    if (entry === 'node_modules' || entry.startsWith('.'))
      continue

    const fullPath = join(root, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      walkMarkdown(fullPath, files)
      continue
    }
    if (/\.(md|mdx)$/i.test(entry))
      files.push(fullPath)
  }
  return files
}

export function validatePlatformContentTree(root) {
  if (!existsSync(root))
    return []

  const errors = []
  for (const file of walkMarkdown(root)) {
    const filePath = relative(root, file).split(sep).join('/')
    errors.push(...validatePlatformAuthoring(readFileSync(file, 'utf8'), filePath))
  }
  return errors
}

export function assertPlatformAuthoring(root) {
  const errors = validatePlatformContentTree(root)
  if (errors.length) {
    throw new Error(`Platform authoring checks failed:\n${errors.map(item => `  ${item}`).join('\n')}`)
  }
  return 0
}
