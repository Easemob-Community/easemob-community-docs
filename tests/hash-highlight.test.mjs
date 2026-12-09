import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  HASH_FLASH_DURATION,
  hashTargetId,
  shouldFlashHash,
} from '../.vitepress/support/hash-highlight.mjs'

const contentCss = readFileSync(new URL('../.vitepress/theme/styles/content.css', import.meta.url), 'utf8')

test('hashTargetId decodes anchors and ignores links without a hash', () => {
  assert.equal(hashTargetId('/components/chat-container.html#群组-提及与-所有人'), '群组-提及与-所有人')
  assert.equal(hashTargetId('/components/chat-container.html#%E7%BE%A4%E7%BB%84-%E6%8F%90%E5%8F%8A'), '群组-提及')
  assert.equal(hashTargetId('/guide/quickstart.html'), null)
  assert.equal(hashTargetId('/guide/quickstart.html#'), null)
  // 损坏的百分号编码回退到原始文本，而不是抛错打断导航
  assert.equal(hashTargetId('/guide/quickstart.html#%E0%A4%A'), '%E0%A4%A')
})

test('only cross-page navigation with a hash flashes the target heading', () => {
  assert.equal(shouldFlashHash('/guide/changelog', '/components/chat-container.html', '/components/chat-container.html#群组-提及与-所有人'), true)
  // 同页目录点击：不闪
  assert.equal(shouldFlashHash('/components/chat-container.html', '/components/chat-container.html', '/components/chat-container.html#群组-提及与-所有人'), false)
  // 普通换页：没有落点可提示
  assert.equal(shouldFlashHash('/guide/changelog', '/components/button.html', '/components/button.html'), false)
})

test('the flash stylesheet keeps one pulse and honors reduced motion', () => {
  assert.match(contentCss, /\.doc-hash-flash\s*\{[^}]*animation:\s*doc-hash-flash\s+1\.4s/)
  assert.match(contentCss, /@keyframes doc-hash-flash/)
  assert.match(contentCss, /prefers-reduced-motion:\s*reduce[\s\S]*?\.doc-hash-flash\s*\{[^}]*animation:\s*none/)
  // JavaScript 定时器与 CSS 动画时长一致，避免 class 提前摘掉截断动画
  assert.equal(HASH_FLASH_DURATION, 1400)
})
