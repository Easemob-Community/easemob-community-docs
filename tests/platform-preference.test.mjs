import assert from 'node:assert/strict'
import test from 'node:test'
import {
  PLATFORMS,
  PLATFORM_KEYS,
  PLATFORM_QUERY_KEY,
  PLATFORM_STORAGE_KEY,
  getPlatformLabel,
  isPlatformKey,
  normalizePlatform,
} from '../.vitepress/support/platforms.mjs'
import {
  buildPlatformHref,
  readPlatformQuery,
  readStoredPlatform,
  resolvePlatform,
  writeStoredPlatform,
} from '../.vitepress/support/platform-preference.mjs'

function storage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    dump: () => Object.fromEntries(map),
  }
}

test('platform registry keeps a stable, unique order', () => {
  assert.deepEqual(PLATFORM_KEYS, ['android', 'harmony'])
  assert.equal(new Set(PLATFORM_KEYS).size, PLATFORM_KEYS.length)
  assert.deepEqual(PLATFORMS.map(item => item.label), ['Android', 'HarmonyOS'])
})

test('platform normalization accepts aliases and case but stays strict about unknown keys', () => {
  assert.equal(normalizePlatform('harmony'), 'harmony')
  assert.equal(normalizePlatform('HarmonyOS'), 'harmony')
  assert.equal(normalizePlatform(' HARMONYOS '), 'harmony')
  assert.equal(normalizePlatform('Android'), 'android')
  assert.equal(normalizePlatform('ios'), undefined)
  assert.equal(normalizePlatform(''), undefined)
  assert.equal(normalizePlatform(undefined), undefined)
  assert.equal(normalizePlatform(42), undefined)

  assert.equal(isPlatformKey('android'), true)
  assert.equal(isPlatformKey('HarmonyOS'), false)
  assert.equal(isPlatformKey('ios'), false)
  assert.equal(isPlatformKey(undefined), false)
})

test('platform labels are resolved from the registry only', () => {
  assert.equal(getPlatformLabel('harmony'), 'HarmonyOS')
  assert.equal(getPlatformLabel('ios'), undefined)
})

test('resolvePlatform prefers the requested platform, then storage, then fallback, then the first available', () => {
  const available = ['android', 'harmony']
  assert.equal(
    resolvePlatform({ available, requested: 'harmony', stored: 'android', fallback: 'android' }),
    'harmony',
  )
  assert.equal(
    resolvePlatform({ available, requested: 'ios', stored: 'harmony', fallback: 'android' }),
    'harmony',
  )
  assert.equal(
    resolvePlatform({ available, requested: 'harmony', stored: 'ios', fallback: 'android' }),
    'harmony',
  )
  assert.equal(
    resolvePlatform({ available, requested: 'ios', stored: 'ios', fallback: 'android' }),
    'android',
  )
  assert.equal(
    resolvePlatform({ available: ['harmony', 'android'], requested: 'ios', stored: 'ios', fallback: 'ios' }),
    'harmony',
  )
})

test('resolvePlatform never returns a platform outside the available set', () => {
  assert.equal(resolvePlatform({ available: ['harmony'], requested: 'android', stored: 'android' }), 'harmony')
  assert.equal(resolvePlatform({ available: ['harmony', 'HarmonyOS', 'ios'], fallback: 'android' }), 'harmony')
  assert.equal(resolvePlatform({ available: [] }), undefined)
  assert.equal(resolvePlatform(), undefined)
})

test('stored platform reads are normalized and tolerant of storage failures', () => {
  assert.equal(readStoredPlatform(storage({ [PLATFORM_STORAGE_KEY]: 'harmony' })), 'harmony')
  assert.equal(readStoredPlatform(storage({ [PLATFORM_STORAGE_KEY]: 'HARMONYOS' })), 'harmony')
  assert.equal(readStoredPlatform(storage({ [PLATFORM_STORAGE_KEY]: 'ios' })), undefined)
  assert.equal(readStoredPlatform(storage()), undefined)
  assert.equal(readStoredPlatform(null), undefined)
  assert.equal(readStoredPlatform({
    getItem() {
      throw new Error('blocked')
    },
  }), undefined)
})

test('stored platform writes keep only registry keys and fail silently', () => {
  const target = storage()
  assert.equal(writeStoredPlatform(target, 'HarmonyOS'), true)
  assert.equal(target.dump()[PLATFORM_STORAGE_KEY], 'harmony')

  assert.equal(writeStoredPlatform(target, 'ios'), false)
  assert.equal(target.dump()[PLATFORM_STORAGE_KEY], 'harmony')

  assert.equal(writeStoredPlatform(null, 'android'), false)
  assert.equal(writeStoredPlatform({
    setItem() {
      throw new Error('quota')
    },
  }, 'android'), false)
})

test('platform query parsing ignores unknown values and respects the available set', () => {
  assert.equal(PLATFORM_QUERY_KEY, 'platform')
  assert.equal(readPlatformQuery('?platform=harmony', ['android', 'harmony']), 'harmony')
  assert.equal(readPlatformQuery('?foo=1&platform=HARMONYOS', ['android', 'harmony']), 'harmony')
  assert.equal(readPlatformQuery('platform=android', ['android', 'harmony']), 'android')
  assert.equal(readPlatformQuery('?platform=ios', ['android', 'harmony']), undefined)
  assert.equal(readPlatformQuery('?platform=harmony', ['android']), undefined)
  assert.equal(readPlatformQuery('?platform=harmony'), 'harmony')
  assert.equal(readPlatformQuery('', ['android', 'harmony']), undefined)
  assert.equal(readPlatformQuery('?platform=', ['android', 'harmony']), undefined)
  assert.equal(readPlatformQuery(null, ['android', 'harmony']), undefined)
})

test('platform href builder preserves path, unrelated params and hash', () => {
  assert.equal(
    buildPlatformHref('/uniapp/guide/screenshots?from=nav#sec-2', 'harmony', ['android', 'harmony']),
    '/uniapp/guide/screenshots?from=nav&platform=harmony#sec-2',
  )
  assert.equal(
    buildPlatformHref('/uniapp/guide/screenshots?platform=android#top', 'harmony', ['android', 'harmony']),
    '/uniapp/guide/screenshots?platform=harmony#top',
  )
  assert.equal(
    buildPlatformHref('/uniapp/guide/screenshots?platform=harmony', 'ios', ['android', 'harmony']),
    '/uniapp/guide/screenshots',
  )
  assert.equal(
    buildPlatformHref('/path?platform=harmony', 'harmony', undefined),
    '/path?platform=harmony',
  )
  assert.equal(
    buildPlatformHref('/path?platform=harmony', 'ios', undefined),
    '/path',
  )
})
