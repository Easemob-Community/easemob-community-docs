import assert from 'node:assert/strict'
import test from 'node:test'
import { codeGroupKey, pickSyncedIndex } from '../.vitepress/support/code-group.mjs'

test('code group keys are order sensitive', () => {
  assert.equal(codeGroupKey(['npm', 'pnpm']), 'npm\u001fpnpm')
  assert.notEqual(codeGroupKey(['npm', 'pnpm']), codeGroupKey(['pnpm', 'npm']))
  assert.equal(codeGroupKey(['a', 'b']), 'a\u001fb')
})

test('code group keys tolerate missing or invalid label lists', () => {
  assert.equal(codeGroupKey([]), '')
  assert.equal(codeGroupKey(undefined), '')
  assert.equal(codeGroupKey('npm'), '')
  assert.equal(codeGroupKey([null, undefined]), '\u001f')
})

test('pickSyncedIndex finds the requested label and reports misses', () => {
  const labels = ['npm', 'pnpm', 'yarn']
  assert.equal(pickSyncedIndex(labels, 'pnpm'), 1)
  assert.equal(pickSyncedIndex(labels, 'bun'), -1)
  assert.equal(pickSyncedIndex([], 'npm'), -1)
  assert.equal(pickSyncedIndex(undefined, 'npm'), -1)
})

test('pickSyncedIndex uses the first occurrence for duplicated labels', () => {
  assert.equal(pickSyncedIndex(['npm', 'npm'], 'npm'), 0)
})
