import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { tokenizeDocsText } from '../.vitepress/support/search-tokenizer.mjs'

test('中文连续片段切成相邻二字，整句不再是一个超长 token', () => {
  const tokens = tokenizeDocsText('消息发送失败后如何重试')

  assert.ok(tokens.includes('消息'))
  assert.ok(tokens.includes('发送'))
  assert.ok(tokens.includes('失败'))
  assert.ok(tokens.includes('重试'))
  assert.ok(!tokens.includes('消息发送失败后如何重试'))
  assert.equal(tokens.length, 10)
})

test('单字中文保留单字，标点与换行作为分隔符', () => {
  assert.deepEqual(tokenizeDocsText('群'), ['群'])
  assert.deepEqual(tokenizeDocsText('连接，断开。'), ['连接', '断开'])
  assert.deepEqual(tokenizeDocsText('a\nb\tc'), ['a', 'b', 'c'])
})

test('中英混排时英文按单词切分并转小写，中文仍走二字组合', () => {
  assert.deepEqual(tokenizeDocsText('EmUIKit 初始化'), ['emuikit', '初始', '始化'])
  assert.deepEqual(tokenizeDocsText('useChat()'), ['usechat'])
})

test('查询与索引使用同一分词结果，常见配置词可以被切出来', () => {
  for (const term of ['禁用', '加载中', '网络重连', '下拉刷新', '输入框']) {
    assert.ok(tokenizeDocsText(term).length > 0, term)
  }
  assert.deepEqual(tokenizeDocsText('加载中'), ['加载', '载中'])
})

test('分词函数自包含，可以被 VitePress 序列化后在客户端还原', () => {
  const restored = new Function(`return ${tokenizeDocsText.toString()}`)()

  assert.equal(typeof restored, 'function')
  assert.deepEqual(restored('消息撤回'), tokenizeDocsText('消息撤回'))
})

test('站点配置把分词器同时交给索引侧和查询侧', () => {
  const config = readFileSync(new URL('../.vitepress/config.ts', import.meta.url), 'utf8')

  assert.match(config, /import \{ tokenizeDocsText \} from '\.\/support\/search-tokenizer\.mjs'/)
  assert.match(config, /miniSearch: \{\s*options: \{\s*tokenize: tokenizeDocsText,/)
})
