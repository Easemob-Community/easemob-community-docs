import assert from 'node:assert/strict'
import test from 'node:test'
import { removeStaleMermaidNodes } from '../.vitepress/support/mermaid-cleanup.mjs'

function fakeNode(id) {
  return {
    id,
    removed: false,
    remove() {
      this.removed = true
    },
  }
}

test('stale mermaid temp containers are removed and counted', () => {
  const nodes = [fakeNode('dmermaid-1'), fakeNode('dmermaid-2')]
  let selector = null
  const doc = {
    querySelectorAll(value) {
      selector = value
      return nodes
    },
  }

  assert.equal(removeStaleMermaidNodes(doc), 2)
  assert.equal(selector, 'body > div[id^="dmermaid-"]')
  assert.equal(nodes.every(node => node.removed), true)
})

test('cleanup is a no-op when nothing is left behind', () => {
  assert.equal(removeStaleMermaidNodes({ querySelectorAll: () => [] }), 0)
  assert.equal(removeStaleMermaidNodes(undefined), 0)
  assert.equal(removeStaleMermaidNodes(null), 0)
  assert.equal(removeStaleMermaidNodes({}), 0)
})

test('nodes without a remove method do not break the cleanup', () => {
  assert.doesNotThrow(() => removeStaleMermaidNodes({
    querySelectorAll: () => [{ id: 'dmermaid-x' }],
  }))
})
