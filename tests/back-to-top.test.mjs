import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

const component = read('.vitepress/theme/components/BackToTop.vue')
const layout = read('.vitepress/theme/Layout.vue')

test('back to top tracks the 400px threshold and cleans up its passive listener', () => {
  assert.match(component, /const SCROLL_THRESHOLD = 400/)
  assert.match(component, /window\.scrollY\s*>=\s*SCROLL_THRESHOLD/)
  assert.match(component, /window\.addEventListener\('scroll', updateVisibility, \{ passive: true \}\)/)
  assert.match(component, /window\.removeEventListener\('scroll', updateVisibility\)/)
  assert.match(component, /onMounted\(/)
  assert.match(component, /onBeforeUnmount\(/)
})

test('back to top scrolls smoothly unless reduced motion is requested', () => {
  assert.match(component, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/)
  assert.match(component, /window\.scrollTo\(\{[\s\S]*top: 0,[\s\S]*behavior: .*'auto'.*'smooth'[\s\S]*\}\)/)
  assert.match(component, /@click="scrollToTop"/)
})

test('back to top is an accessible, theme-aware conditional button', () => {
  assert.match(component, /<Transition name="back-to-top">/)
  assert.match(component, /<button[\s\S]*v-if="visible"[\s\S]*type="button"[\s\S]*aria-label="回到顶部"/)
  assert.match(component, /<svg[\s\S]*aria-hidden="true"/)
  assert.match(component, /position: fixed/)
  assert.match(component, /width: 44px/)
  assert.match(component, /height: 44px/)
  assert.match(component, /var\(--doc-radius-pill\)/)
  assert.match(component, /var\(--doc-motion-base\)/)
  assert.match(component, /:focus-visible/)
  assert.match(component, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(component, /@media \(max-width: 767px\)/)
})

test('the global layout mounts back to top without removing update checks', () => {
  assert.match(layout, /import BackToTop from '\.\/components\/BackToTop\.vue'/)
  assert.match(layout, /<CheckUpdates\s*\/>\s*<BackToTop\s*\/>/)
})
