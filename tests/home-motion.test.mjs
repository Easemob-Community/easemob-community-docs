import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = relativePath => readFileSync(new URL(relativePath, root), 'utf8')

test('motion-v and its VueUse peer are explicit runtime dependencies', () => {
  const packageJson = JSON.parse(read('package.json'))

  assert.match(packageJson.dependencies['motion-v'], /^\^2\.9\.0$/)
  assert.match(packageJson.dependencies['@vueuse/core'], /^\^12\.4\.0$/)
})

test('the portal opts into user-aware motion reduction', () => {
  const source = read('.vitepress/theme/components/home/CommunityHome.vue')

  assert.match(source, /import\s*\{\s*MotionConfig\s*\}\s*from\s*'motion-v'/)
  assert.match(source, /<MotionConfig\s+reduced-motion="user">/)
})

test('code panels use AnimatePresence with reduced-motion-safe wait transitions', () => {
  const source = read('.vitepress/theme/components/home/HomeCodeShowcase.vue')

  assert.match(source, /import\s*\{\s*AnimatePresence,\s*motion,\s*useReducedMotion\s*\}\s*from\s*'motion-v'/)
  assert.match(source, /const shouldReduceMotion = useReducedMotion\(\)/)
  assert.match(source, /<AnimatePresence\s+mode="wait"\s+:initial="false">/)
  assert.match(source, /<motion\.div[\s\S]*:initial="\{ opacity: 0, y: shouldReduceMotion \? 0 : 6 \}"/)
  assert.match(source, /:animate="\{ opacity: 1, y: 0 \}"/)
  assert.match(source, /:exit="\{ opacity: 0, y: shouldReduceMotion \? 0 : -4 \}"/)
})

test('ecosystem cards and hero actions use reduced-motion-safe spring gestures', () => {
  const ecosystem = read('.vitepress/theme/components/home/HomeEcosystem.vue')
  const hero = read('.vitepress/theme/components/home/HomeHero.vue')
  const community = read('.vitepress/theme/components/home/HomeCommunity.vue')

  for (const source of [ecosystem, hero, community]) {
    assert.match(source, /import\s*\{\s*motion,\s*useReducedMotion\s*\}\s*from\s*'motion-v'/)
    assert.match(source, /const shouldReduceMotion = useReducedMotion\(\)/)
    assert.match(source, /<motion\.a/)
    assert.match(source, /:whilePress="\{ scale: shouldReduceMotion \? 1 : 0\.98 \}"/)
  }

  assert.match(ecosystem, /:whileHover="\{ y: shouldReduceMotion \? 0 : -4 \}"/)
  assert.match(hero, /:whileHover="\{ y: shouldReduceMotion \? 0 : -2 \}"/)
  assert.match(community, /:whileHover="\{ y: shouldReduceMotion \? 0 : -2 \}"/)
  assert.match(ecosystem, /type: 'spring', stiffness: 420, damping: 28/)
})

test('motion elements keep a single transform owner', () => {
  const style = read('.vitepress/theme/styles/home.css')
  const ecosystem = read('.vitepress/theme/components/home/HomeEcosystem.vue')
  const buttonTransition = style.match(/\.home-button\s*\{[^}]*transition:\s*([^;]+)/)?.[1]
  const cardTransition = style.match(/\.home-ecosystem__card\s*\{[^}]*transition:\s*([^;]+)/)?.[1]

  assert.ok(buttonTransition)
  assert.ok(cardTransition)
  assert.doesNotMatch(buttonTransition, /transform/)
  assert.doesNotMatch(cardTransition, /transform/)
  assert.doesNotMatch(style, /\.home-button:hover\s*\{[^}]*transform:/s)
  assert.doesNotMatch(style, /\.home-ecosystem__card:hover\s*\{[^}]*transform:/s)
  assert.match(ecosystem, /class="home-ecosystem__item home-reveal"/)
  assert.doesNotMatch(ecosystem, /class="home-ecosystem__card home-reveal"/)
  assert.match(style, /\.home-ecosystem__item--solutions/)
})

test('reduced motion clears cached inline transform targets', () => {
  const style = read('.vitepress/theme/styles/home.css')
  const reducedMotion = style.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1]

  assert.ok(reducedMotion)
  for (const selector of ['.home-code__panel', '.home-button', '.home-ecosystem__card']) {
    assert.ok(reducedMotion.includes(selector), `${selector} should have a reduced-motion transform override`)
  }
  assert.match(reducedMotion, /transform:\s*none\s*!important/)
})
