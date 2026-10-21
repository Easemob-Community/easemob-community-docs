import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import {
  assertPublicContent,
  assertSafeManifest,
  loadManifest,
  resolveSourceRoots,
  syncProduct,
} from '../scripts/sync-content.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'community-docs-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

function manifest(entries = []) {
  return {
    product: 'uniapp',
    entries,
    versionFiles: { uniapp: 'package.json' },
  }
}

test('source roots default to sibling repositories and honor explicit overrides', () => {
  const cwd = '/workspace/easemob-community-docs'
  assert.deepEqual(resolveSourceRoots({}, cwd), {
    vue: resolve(cwd, '../easemob-uikit-vue'),
    uniapp: resolve(cwd, '../easemob-uikit-uniapp'),
    solutions: resolve(cwd, '../easemob-customer-service'),
  })
  assert.deepEqual(resolveSourceRoots({ VUE_UIKIT_ROOT: '/repos/vue', UNIAPP_UIKIT_ROOT: '/repos/uni', CUSTOMER_SERVICE_ROOT: '/repos/cs' }, cwd), {
    vue: '/repos/vue',
    uniapp: '/repos/uni',
    solutions: '/repos/cs',
  })
})

test('manifest loading rejects a missing manifest with its concrete path', async t => {
  const root = fixture(t)
  await assert.rejects(
    loadManifest(root, 'docs/docs.manifest.mjs'),
    error => error.message.includes(join(root, 'docs/docs.manifest.mjs')),
  )
})

test('manifest validation rejects source and destination path traversal', () => {
  assert.throws(
    () => assertSafeManifest(manifest([{ from: '../private.md', to: 'index.md' }])),
    /outside the source root/,
  )
  assert.throws(
    () => assertSafeManifest(manifest([{ from: 'index.md', to: '../outside.md' }])),
    /outside the content root/,
  )
})

test('manifest validation rejects colliding destinations', () => {
  assert.throws(
    () => assertSafeManifest(manifest([
      { from: 'one.md', to: 'guide/index.md' },
      { from: 'two.md', to: 'guide/index.md' },
    ])),
    /Duplicate content destination/,
  )
})

test('product sync copies only declared content and validates version files', t => {
  const root = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(join(root, 'docs'), { recursive: true })
  writeFileSync(join(root, 'docs', 'public.md'), 'public guide')
  writeFileSync(join(root, 'docs', 'STATUS.md'), 'internal status')
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0-rc.1"}')

  syncProduct({
    sourceRoot: root,
    manifest: manifest([{ from: 'docs/public.md', to: 'uniapp/guide/index.md' }]),
    outDir,
  })

  assert.equal(readFileSync(join(outDir, 'uniapp/guide/index.md'), 'utf8'), 'public guide')
  assert.throws(() => readFileSync(join(outDir, 'docs/STATUS.md')), /ENOENT/)
  assert.throws(() => readFileSync(join(outDir, 'uniapp/STATUS.md')), /ENOENT/)
})

test('product sync applies manifest link replacements only to Markdown output', t => {
  const root = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(join(root, 'docs'), { recursive: true })
  const source = '[multi](./GUIDE-MULTI-SCENARIO.md) and [readme](../README.md)'
  writeFileSync(join(root, 'docs', 'public.md'), source)
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0-rc.1"}')
  const productManifest = manifest([{ from: 'docs/public.md', to: 'uniapp/guide/quickstart.md' }])
  productManifest.markdownReplacements = {
    './GUIDE-MULTI-SCENARIO.md': './multi-scenario.md',
    '../README.md': './overview.md',
  }

  syncProduct({ sourceRoot: root, manifest: productManifest, outDir })

  assert.equal(
    readFileSync(join(outDir, 'uniapp/guide/quickstart.md'), 'utf8'),
    '[multi](./multi-scenario.md) and [readme](./overview.md)',
  )
  assert.equal(readFileSync(join(root, 'docs/public.md'), 'utf8'), source)
})

test('product sync rejects a declared source that does not exist', t => {
  const root = fixture(t)
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0"}')
  assert.throws(
    () => syncProduct({
      sourceRoot: root,
      manifest: manifest([{ from: 'docs/missing.md', to: 'uniapp/missing.md' }]),
      outDir: join(root, 'out'),
    }),
    /Declared source does not exist/,
  )
})

test('public content check rejects internal uniApp planning and status documents', t => {
  const root = fixture(t)
  mkdirSync(join(root, 'uniapp'), { recursive: true })
  writeFileSync(join(root, 'uniapp', 'STATUS.md'), 'internal')
  assert.throws(() => assertPublicContent(root), /Internal uniApp document is not publishable/)
})

test('syncAll validates source manifests before running generators', async t => {
  const cwd = fixture(t)
  const previousRoot = process.env.VUE_UIKIT_ROOT
  process.env.VUE_UIKIT_ROOT = join(cwd, 'missing-vue')
  t.after(() => {
    if (previousRoot === undefined)
      delete process.env.VUE_UIKIT_ROOT
    else
      process.env.VUE_UIKIT_ROOT = previousRoot
  })
  const { syncAll } = await import('../scripts/sync-content.mjs')

  await assert.rejects(
    syncAll({ generate: true, cwd }),
    /Manifest does not exist: .*missing-vue.*docs\.manifest\.mjs/,
  )
})

test('manifest validation rejects a uniApp whole-directory source with a trailing slash', () => {
  assert.throws(
    () => assertSafeManifest(manifest([{ from: 'docs/', to: 'uniapp' }])),
    /explicit public allowlist/,
  )
})

test('public content check rejects internal documents after HTML rendering', t => {
  const root = fixture(t)
  mkdirSync(join(root, 'uniapp'), { recursive: true })
  writeFileSync(join(root, 'uniapp', 'PLAN.html'), '<p>internal</p>')
  assert.throws(() => assertPublicContent(root), /Internal uniApp document is not publishable/)
})

test('public content check rejects a bare internal review filename', t => {
  const root = fixture(t)
  mkdirSync(join(root, 'uniapp'), { recursive: true })
  writeFileSync(join(root, 'uniapp', 'REVIEW.md'), 'internal')
  assert.throws(() => assertPublicContent(root), /Internal uniApp document is not publishable/)
})

test('product sync prepends Markdown frontmatter when manifest declares prependMarkdown', t => {
  const root = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(join(root, 'docs'), { recursive: true })
  writeFileSync(join(root, 'docs', 'public.md'), '# title')
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0"}')
  const productManifest = manifest([{ from: 'docs/public.md', to: 'solutions/x/index.md' }])
  productManifest.prependMarkdown = '---\neditLink: false\n---\n\n'

  syncProduct({ sourceRoot: root, manifest: productManifest, outDir })

  assert.equal(
    readFileSync(join(outDir, 'solutions/x/index.md'), 'utf8'),
    '---\neditLink: false\n---\n\n# title',
  )
})

test('manifest validation rejects a non-string prependMarkdown', () => {
  const productManifest = manifest()
  productManifest.prependMarkdown = 42
  assert.throws(() => assertSafeManifest(productManifest), /prependMarkdown must be a string/)
})

test('repo solutions manifest passes safety validation and declares unique destinations', async () => {
  const { default: solutionsManifest } = await import('../solutions.manifest.mjs')
  assertSafeManifest(solutionsManifest)
  assert.equal(solutionsManifest.product, 'solutions')
  assert.deepEqual(solutionsManifest.versionFiles, {})
  assert.ok(solutionsManifest.entries.length > 0)
  for (const entry of solutionsManifest.entries) {
    assert.ok(entry.from.startsWith('easemob-customer-docs/'), `unexpected source: ${entry.from}`)
    assert.ok(entry.to.startsWith('solutions/'), `unexpected destination: ${entry.to}`)
  }
})
