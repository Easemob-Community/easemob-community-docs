import assert from 'node:assert/strict'
import test from 'node:test'
import { filterHeaderTree, isHiddenFromToc } from '../.vitepress/support/toc-visibility.mjs'

function element({ tagName = 'H2', hidden = false, attrs = {}, parent = null } = {}) {
  return {
    tagName,
    hidden,
    parentElement: parent,
    getAttribute: name => (name in attrs ? attrs[name] : null),
    hasAttribute: name => name in attrs,
  }
}

test('visible headings are not hidden', () => {
  assert.equal(isHiddenFromToc(element()), false)
  assert.equal(isHiddenFromToc(element({ tagName: 'SECTION', attrs: { 'data-state': 'open' } })), false)
  assert.equal(isHiddenFromToc(element({ attrs: { role: 'tabpanel', 'data-state': 'active' } })), false)
})

test('hidden ancestors are detected through hidden, aria-hidden, inert and data-state', () => {
  const hiddenSelf = element({ hidden: true })
  assert.equal(isHiddenFromToc(hiddenSelf), true)

  assert.equal(isHiddenFromToc(element({ parent: element({ hidden: true }) })), true)
  assert.equal(isHiddenFromToc(element({ parent: element({ attrs: { 'aria-hidden': 'true' } }) })), true)
  assert.equal(isHiddenFromToc(element({ attrs: { inert: '' } })), true)
  assert.equal(isHiddenFromToc(element({ attrs: { role: 'tabpanel', 'data-state': 'inactive' } })), true)
  assert.equal(isHiddenFromToc(element({ attrs: { role: 'region', 'data-state': 'closed' } })), true)
  assert.equal(isHiddenFromToc(element({ tagName: 'SECTION', attrs: { 'data-state': 'closed' } })), true)
  assert.equal(
    isHiddenFromToc(element({ parent: element({ parent: element({ attrs: { 'aria-hidden': 'true' } }) }) })),
    true,
  )
  assert.equal(isHiddenFromToc(element({ attrs: { 'aria-hidden': 'false' } })), false)
})

test('header tree drops hidden headings together with their subtree', () => {
  const items = [
    {
      title: '核心界面',
      element: element({ hidden: true }),
      children: [{ title: '登录', element: element() }],
    },
    { title: '页面主流程', element: element() },
  ]

  assert.deepEqual(
    filterHeaderTree(items).map(item => item.title),
    ['页面主流程'],
  )
})

test('header tree keeps visible parents when a child is hidden and preserves order', () => {
  const items = [
    {
      title: '核心界面',
      element: element(),
      children: [
        { title: '登录', element: element({ hidden: true }) },
        { title: '会话列表', element: element() },
      ],
    },
    { title: '页面主流程', element: element() },
  ]

  const result = filterHeaderTree(items)
  assert.deepEqual(result.map(item => item.title), ['核心界面', '页面主流程'])
  assert.deepEqual(result[0].children?.map(item => item.title), ['会话列表'])
  assert.equal(result[1].children, undefined)
})

test('header tree keeps an empty children array out of the result', () => {
  const result = filterHeaderTree([
    {
      title: '核心界面',
      element: element(),
      children: [{ title: '登录', element: element({ hidden: true }) }],
    },
  ])

  assert.equal(result.length, 1)
  assert.equal('children' in result[0], false)
})

test('filterHeaderTree accepts an injected visibility predicate', () => {
  const items = [
    { title: 'a', element: element() },
    { title: 'b', element: element() },
  ]

  assert.deepEqual(
    filterHeaderTree(items, item => item.title === 'a').map(item => item.title),
    ['b'],
  )
})

test('boundary stops the ancestor walk so drawer-induced inert on the shell is ignored', () => {
  const shell = element({ attrs: { inert: '' } })
  const content = element({ parent: shell })
  const heading = element({ parent: content })

  assert.equal(isHiddenFromToc(heading), true)
  assert.equal(isHiddenFromToc(heading, { boundary: content }), false)
})

test('hidden platform panels inside the content boundary are still filtered', () => {
  const shell = element({ attrs: { inert: '' } })
  const content = element({ parent: shell })
  const panel = element({ parent: content, attrs: { 'aria-hidden': 'true' } })
  const heading = element({ parent: panel })

  assert.equal(isHiddenFromToc(heading, { boundary: content }), true)
})
