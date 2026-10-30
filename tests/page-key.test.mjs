import assert from 'node:assert/strict'
import test from 'node:test'
import { locationPageKey, servedPageKey, htmlFallbackPath } from '../.vitepress/support/page-key.mjs'

function docWithPreloads(hrefs) {
  return {
    querySelectorAll: () => hrefs.map(href => ({ getAttribute: () => href })),
  }
}

test('locationPageKey normalizes trailing-slash directory URLs', () => {
  assert.equal(locationPageKey('/'), 'index.md')
  assert.equal(locationPageKey('/solutions/'), 'solutions_index.md')
  assert.equal(locationPageKey('/solutions/merchant-multi-role/'), 'solutions_merchant-multi-role_index.md')
  assert.equal(locationPageKey('/uniapp/'), 'uniapp_index.md')
})

test('locationPageKey normalizes explicit .html URLs', () => {
  assert.equal(locationPageKey('/solutions/index.html'), 'solutions_index.md')
  assert.equal(locationPageKey('/guide/quickstart.html'), 'guide_quickstart.md')
})

test('locationPageKey tolerates extensionless paths', () => {
  assert.equal(locationPageKey('/guide/quickstart'), 'guide_quickstart.md')
})

test('servedPageKey extracts the page key from the page-data modulepreload', () => {
  const doc = docWithPreloads([
    '/assets/chunks/virtual_mermaid-config.DDnGl6nM.js',
    '/assets/solutions_index.md.CL9ZsBVD.lean.js',
    '/assets/app.C-1nLEmw.js',
  ])
  assert.equal(servedPageKey(doc), 'solutions_index.md')
})

test('servedPageKey returns null when no page-data preload exists', () => {
  const doc = docWithPreloads(['/assets/chunks/framework.CPkwV0qi.js'])
  assert.equal(servedPageKey(doc), null)
})

test('htmlFallbackPath maps directory and extensionless URLs to explicit .html', () => {
  assert.equal(htmlFallbackPath('/solutions/'), '/solutions/index.html')
  assert.equal(htmlFallbackPath('/'), '/index.html')
  assert.equal(htmlFallbackPath('/solutions'), '/solutions.html')
  assert.equal(htmlFallbackPath('/guide/quickstart'), '/guide/quickstart.html')
})

test('htmlFallbackPath refuses .html URLs to avoid redirect loops', () => {
  assert.equal(htmlFallbackPath('/solutions/index.html'), null)
})
test('directory URL served with home HTML is detected as a mismatch', () => {
  // CDN 把 /solutions/ 回退成首页 HTML：HTML 预载的是首页 chunk
  const doc = docWithPreloads(['/assets/index.md.BLZHZBzV.lean.js'])
  assert.notEqual(servedPageKey(doc), locationPageKey('/solutions/'))
})

test('matching page is not flagged as a mismatch', () => {
  const doc = docWithPreloads(['/assets/solutions_index.md.CL9ZsBVD.lean.js'])
  assert.equal(servedPageKey(doc), locationPageKey('/solutions/'))
  assert.equal(servedPageKey(doc), locationPageKey('/solutions/index.html'))
})
