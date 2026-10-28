import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import { useCheckUpdates } from '../.vitepress/theme/useCheckUpdates.mjs'

const globalKeys = ['location', 'document', 'fetch', 'setInterval', 'clearInterval']
const originalGlobals = new Map(
  globalKeys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
)

let fakeDocument
let fakeTimers
let reloadCount

function createDocument() {
  const listeners = new Map()
  return {
    visibilityState: 'visible',
    listeners,
    addEventListener(type, handler) {
      listeners.set(type, handler)
    },
    removeEventListener(type, handler) {
      if (listeners.get(type) === handler)
        listeners.delete(type)
    },
    dispatch(type) {
      listeners.get(type)?.()
    },
  }
}

function createTimers() {
  let nextId = 1
  const intervals = new Map()
  globalThis.setInterval = (callback, delay) => {
    const id = nextId++
    intervals.set(id, { callback, delay })
    return id
  }
  globalThis.clearInterval = (id) => {
    intervals.delete(id)
  }
  return {
    intervals,
    async runNext() {
      const [entry] = intervals.values()
      assert.ok(entry, 'an interval should be scheduled')
      entry.callback()
      await flushPromises()
    },
  }
}

function flushPromises() {
  return new Promise(resolve => setImmediate(resolve))
}

function mockFetchSequence(tags) {
  const calls = []
  globalThis.fetch = async (...args) => {
    calls.push(args)
    const tag = tags[Math.min(calls.length - 1, tags.length - 1)] ?? {}
    return {
      ok: tag.ok ?? true,
      headers: {
        get(name) {
          const key = name.toLowerCase()
          if (key === 'etag') return tag.etag ?? null
          if (key === 'last-modified') return tag.lastModified ?? null
          return null
        },
      },
    }
  }
  return calls
}

beforeEach(() => {
  reloadCount = 0
  globalThis.location = {
    hostname: 'docs.example.com',
    reload() {
      reloadCount += 1
    },
  }
  fakeDocument = createDocument()
  globalThis.document = fakeDocument
  fakeTimers = createTimers()
})

afterEach(() => {
  for (const key of globalKeys) {
    const descriptor = originalGlobals.get(key)
    if (descriptor)
      Object.defineProperty(globalThis, key, descriptor)
    else
      delete globalThis[key]
  }
})

test('the first response only establishes an ETag baseline', async () => {
  const calls = mockFetchSequence([{ etag: '"v1"' }])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()

  assert.equal(hasUpdate.value, false)
  assert.deepEqual(calls[0], ['/', {
    cache: 'no-cache',
    method: 'GET',
    redirect: 'manual',
  }])
})

test('an ETag change shows the update and short-circuits later checks', async () => {
  const calls = mockFetchSequence([{ etag: '"v1"' }, { etag: '"v2"' }])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()
  await checkForUpdates()
  await checkForUpdates()

  assert.equal(hasUpdate.value, true)
  assert.equal(calls.length, 2)
})

test('Last-Modified is used when ETag is absent', async () => {
  mockFetchSequence([
    { lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT' },
    { lastModified: 'Tue, 02 Jan 2024 00:00:00 GMT' },
  ])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()
  await checkForUpdates()

  assert.equal(hasUpdate.value, true)
})

test('a response without either fingerprint does not show an update', async () => {
  mockFetchSequence([{}])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()

  assert.equal(hasUpdate.value, false)
})

test('a network failure is silent', async () => {
  globalThis.fetch = async () => {
    throw new Error('network error')
  }
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await assert.doesNotReject(checkForUpdates())
  assert.equal(hasUpdate.value, false)
})

test('an HTTP error fingerprint does not show an update', async () => {
  mockFetchSequence([{ etag: '"v1"' }, { etag: '"v2"', ok: false }])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()
  await checkForUpdates()

  assert.equal(hasUpdate.value, false)
})

test('an HTTP error does not establish the initial baseline', async () => {
  const calls = mockFetchSequence([
    { etag: '"error"', ok: false },
    { etag: '"v1"' },
    { etag: '"v1"' },
  ])
  const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })

  await checkForUpdates()
  await checkForUpdates()
  await checkForUpdates()

  assert.equal(hasUpdate.value, false)
  assert.equal(calls.length, 3)
})

test('local development hostnames never request the entry HTML', async () => {
  const calls = mockFetchSequence([{ etag: '"v1"' }])

  for (const hostname of ['localhost', '127.0.0.1']) {
    globalThis.location.hostname = hostname
    const { hasUpdate, checkForUpdates } = useCheckUpdates({ url: '/' })
    await checkForUpdates()
    assert.equal(hasUpdate.value, false)
  }

  assert.equal(calls.length, 0)
})

test('confirmUpdate reloads the page', async () => {
  mockFetchSequence([{ etag: '"v1"' }, { etag: '"v2"' }])
  const { hasUpdate, checkForUpdates, confirmUpdate } = useCheckUpdates({ url: '/' })

  await checkForUpdates()
  await checkForUpdates()
  confirmUpdate()

  assert.equal(hasUpdate.value, true)
  assert.equal(reloadCount, 1)
})

test('polling checks immediately, runs every minute and stops on an update', async () => {
  const calls = mockFetchSequence([
    { etag: '"v1"' },
    { etag: '"v1"' },
    { etag: '"v2"' },
  ])
  const { hasUpdate, startPolling } = useCheckUpdates({ url: '/', interval: 1 })

  startPolling()
  await flushPromises()
  assert.equal(calls.length, 1)
  assert.equal(fakeTimers.intervals.size, 1)
  assert.equal([...fakeTimers.intervals.values()][0].delay, 60_000)

  await fakeTimers.runNext()
  assert.equal(calls.length, 2)
  assert.equal(hasUpdate.value, false)

  await fakeTimers.runNext()
  assert.equal(calls.length, 3)
  assert.equal(hasUpdate.value, true)
  assert.equal(fakeTimers.intervals.size, 0)
  assert.equal(fakeDocument.listeners.size, 0)
})

test('a non-positive interval disables polling', async () => {
  const calls = mockFetchSequence([{ etag: '"v1"' }])
  const { startPolling } = useCheckUpdates({ url: '/', interval: 0 })

  startPolling()
  await flushPromises()

  assert.equal(calls.length, 0)
  assert.equal(fakeTimers.intervals.size, 0)
  assert.equal(fakeDocument.listeners.size, 0)
})

test('hidden pages pause polling and visible pages check immediately', async () => {
  const calls = mockFetchSequence([{ etag: '"v1"' }, { etag: '"v1"' }, { etag: '"v2"' }])
  const { hasUpdate, startPolling } = useCheckUpdates({ url: '/', interval: 1 })

  startPolling()
  await flushPromises()
  assert.equal(calls.length, 1)

  fakeDocument.visibilityState = 'hidden'
  fakeDocument.dispatch('visibilitychange')
  assert.equal(fakeTimers.intervals.size, 0)

  fakeDocument.visibilityState = 'visible'
  fakeDocument.dispatch('visibilitychange')
  await flushPromises()
  assert.equal(calls.length, 2)
  assert.equal(fakeTimers.intervals.size, 1)
  assert.equal(hasUpdate.value, false)

  await fakeTimers.runNext()
  assert.equal(calls.length, 3)
  assert.equal(hasUpdate.value, true)
})

test('stopPolling clears the timer and visibility listener', async () => {
  mockFetchSequence([{ etag: '"v1"' }])
  const { startPolling, stopPolling } = useCheckUpdates({ url: '/', interval: 1 })

  startPolling()
  await flushPromises()
  stopPolling()

  assert.equal(fakeTimers.intervals.size, 0)
  assert.equal(fakeDocument.listeners.size, 0)
})

test('overlapping checks share one in-flight request', async () => {
  let resolveFetch
  const calls = []
  globalThis.fetch = (...args) => {
    calls.push(args)
    return new Promise((resolve) => {
      resolveFetch = () => resolve({
        headers: { get: name => name.toLowerCase() === 'etag' ? '"v1"' : null },
      })
    })
  }
  const { checkForUpdates } = useCheckUpdates({ url: '/' })

  const first = checkForUpdates()
  const second = checkForUpdates()
  resolveFetch()
  await Promise.all([first, second])

  assert.equal(calls.length, 1)
})

const { readFileSync } = await import('node:fs')
const checkUpdatesComponent = readFileSync(
  new URL('../.vitepress/theme/components/CheckUpdates.vue', import.meta.url),
  'utf8',
)
const docsLayout = readFileSync(new URL('../.vitepress/theme/Layout.vue', import.meta.url), 'utf8')

test('CheckUpdates wires the one-minute lifecycle and refresh-only popup', () => {
  assert.match(checkUpdatesComponent, /import\s*\{\s*EmPopup\s*\}\s*from\s*'@easemob-community\/uikit-im'/)
  assert.match(checkUpdatesComponent, /useCheckUpdates\(\{\s*interval:\s*1\s*\}\)/)
  assert.match(checkUpdatesComponent, /onMounted\(startPolling\)/)
  assert.match(checkUpdatesComponent, /onBeforeUnmount\(stopPolling\)/)
  assert.match(checkUpdatesComponent, /<ClientOnly>/)
  assert.match(checkUpdatesComponent, /:close-on-click-overlay="false"/)
  assert.match(checkUpdatesComponent, /:close-on-esc="false"/)
  assert.match(checkUpdatesComponent, /@click="confirmUpdate"/)
  assert.match(checkUpdatesComponent, /var\(--doc-radius-(md|lg|pill)\)/)
  assert.match(checkUpdatesComponent, /var\(--doc-motion-(fast|base)\)/)
  assert.match(checkUpdatesComponent, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
})

test('CheckUpdates names the modal dialog and contains Tab focus', () => {
  assert.match(checkUpdatesComponent, /const titleId = useId\(\)/)
  assert.match(checkUpdatesComponent, /setAttribute\('aria-labelledby', titleId\)/)
  assert.match(checkUpdatesComponent, /event\.key === 'Tab'/)
  assert.match(checkUpdatesComponent, /event\.preventDefault\(\)/)
  assert.match(checkUpdatesComponent, /refreshButton\.value\?\.focus\(\)/)
  assert.match(checkUpdatesComponent, /@keydown="handleDialogKeydown"/)
})

test('the docs layout mounts CheckUpdates in the global bottom slot', () => {
  assert.match(docsLayout, /import CheckUpdates from '\.\/components\/CheckUpdates\.vue'/)
  assert.match(docsLayout, /<template #layout-bottom>\s*<CheckUpdates\s*\/>\s*<\/template>/)
})
