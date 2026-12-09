import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { applyChangelogDocLinks } from './changelog-doc-links.mjs'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const productManifests = {
  vue: 'apps/docs/docs.manifest.mjs',
  uniapp: 'docs/docs.manifest.mjs',
  callkit: 'docs/docs.manifest.mjs',
}
// 站壳本地持有的 manifest（相对本仓库根目录）；entry 可分别声明远程或门户本地内容源
const localManifests = {
  solutions: 'solutions.manifest.mjs',
  portal: 'portal.manifest.mjs',
}
const productEntryDestinations = {
  vue: { 'index.md': 'vue/index.md' },
}

export function withEntryDestinations(manifest, destinations = {}) {
  return {
    ...manifest,
    entries: manifest.entries.map(entry => ({
      ...entry,
      to: destinations[entry.to] || entry.to,
    })),
  }
}

export function withVueHomepageAssets(manifest) {
  return {
    ...manifest,
    entries: [
      ...manifest.entries,
      {
        from: 'apps/docs/guide/images/overview/main.png',
        to: 'public/guide/images/overview/main.png',
      },
    ],
  }
}

function assertInside(root, target, message) {
  const rel = relative(root, target)
  if (!rel || rel === '..') {
    if (rel === '..')
      throw new Error(message)
    return
  }
  if (rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(rel))
    throw new Error(message)
}

function assertRelativeEntry(value, root, message) {
  if (typeof value !== 'string' || value.length === 0 || isAbsolute(value))
    throw new Error(message)
  assertInside(root, resolve(root, value), message)
}

export function resolveSourceRoots(env = process.env, cwd = process.cwd()) {
  return {
    vue: resolve(cwd, env.VUE_UIKIT_ROOT || '../easemob-uikit-vue'),
    uniapp: resolve(cwd, env.UNIAPP_UIKIT_ROOT || '../easemob-uikit-uniapp'),
    callkit: resolve(cwd, env.CALLKIT_UIKIT_ROOT || '../easemob-uikit-callkit'),
    solutions: resolve(cwd, env.CUSTOMER_SERVICE_ROOT || '../easemob-customer-service'),
  }
}

export function assertSafeManifest(manifest) {
  if (!manifest || typeof manifest.product !== 'string' || !Array.isArray(manifest.entries))
    throw new Error('Manifest requires product and entries')
  if (!manifest.versionFiles || typeof manifest.versionFiles !== 'object')
    throw new Error(`Manifest ${manifest.product} requires versionFiles`)
  if (manifest.prependMarkdown !== undefined && typeof manifest.prependMarkdown !== 'string')
    throw new Error(`Manifest ${manifest.product} prependMarkdown must be a string`)

  const destinations = new Set()
  for (const entry of manifest.entries) {
    assertRelativeEntry(entry.from, '/source', 'Manifest source points outside the source root')
    assertRelativeEntry(entry.to, '/content', 'Manifest destination points outside the content root')
    const normalizedSource = entry.from.replace(/[\\/]+$/, '') || '.'
    if (manifest.product === 'uniapp' && (normalizedSource === 'docs' || normalizedSource === '.'))
      throw new Error('uniApp docs must use an explicit public allowlist')
    if (manifest.product === 'callkit' && (normalizedSource === 'docs' || normalizedSource === '.'))
      throw new Error('CallKit docs must use an explicit public allowlist')
    if (destinations.has(entry.to))
      throw new Error(`Duplicate content destination: ${entry.to}`)
    destinations.add(entry.to)
  }
  for (const versionFile of Object.values(manifest.versionFiles))
    assertRelativeEntry(versionFile, '/source', 'Version file points outside the source root')
}

export async function importManifest(manifestPath) {
  if (!existsSync(manifestPath))
    throw new Error(`Manifest does not exist: ${manifestPath}`)
  const { default: manifest } = await import(pathToFileURL(manifestPath).href)
  assertSafeManifest(manifest)
  return manifest
}

export async function loadManifest(sourceRoot, manifestRelativePath) {
  const manifestPath = resolve(sourceRoot, manifestRelativePath)
  assertInside(sourceRoot, manifestPath, 'Manifest path points outside the source root')
  return importManifest(manifestPath)
}

export function syncProduct({ sourceRoot, manifest, outDir, localRoot }) {
  assertSafeManifest(manifest)
  for (const versionFile of Object.values(manifest.versionFiles)) {
    const versionPath = resolve(sourceRoot, versionFile)
    if (!existsSync(versionPath))
      throw new Error(`Version file does not exist: ${versionPath}`)
    const pkg = JSON.parse(readFileSync(versionPath, 'utf8'))
    if (typeof pkg.version !== 'string' || !pkg.version)
      throw new Error(`Version file has no version: ${versionPath}`)
  }

  for (const entry of manifest.entries) {
    const entrySourceRoot = entry.local ? localRoot : sourceRoot
    if (!entrySourceRoot)
      throw new Error(`localRoot is required for local content: ${entry.from}`)
    const source = resolve(entrySourceRoot, entry.from)
    const destination = resolve(outDir, entry.to)
    assertInside(entrySourceRoot, source, 'Manifest source points outside the source root')
    assertInside(outDir, destination, 'Manifest destination points outside the content root')
    if (!existsSync(source))
      throw new Error(`Declared source does not exist: ${source}`)
    mkdirSync(dirname(destination), { recursive: true })
    if (entry.from.endsWith('.md') && (manifest.markdownReplacements || manifest.prependMarkdown)) {
      let content = readFileSync(source, 'utf8')
      for (const [from, to] of Object.entries(manifest.markdownReplacements || {}))
        content = content.replaceAll(from, to)
      if (manifest.prependMarkdown)
        content = manifest.prependMarkdown + content
      writeFileSync(destination, content)
    }
    else {
      cpSync(source, destination, { recursive: true, force: true })
      if (manifest.product === 'uniapp' && entry.to === 'uniapp/guide/assets') {
        const publicDestination = resolve(outDir, 'public', entry.to)
        assertInside(outDir, publicDestination, 'Manifest destination points outside the content root')
        mkdirSync(dirname(publicDestination), { recursive: true })
        cpSync(source, publicDestination, { recursive: true, force: true })
      }
    }
  }
}

export function assertPublicContent(outDir) {
  const forbidden = /^(?:PLAN|STATUS|SPIKE(?:-|$)|REVIEW(?:-|$)|RELEASE(?:-|$)|EVAL(?:-|$))/i
  const targets = [
    { dir: 'uniapp', label: 'uniApp' },
    { dir: 'callkit', label: 'CallKit' },
  ]
  for (const { dir, label } of targets) {
    const productRoot = resolve(outDir, dir)
    if (!existsSync(productRoot))
      continue
    const pending = [productRoot]
    while (pending.length) {
      const current = pending.pop()
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const path = resolve(current, entry.name)
        const basename = entry.name.replace(/\.[^.]+$/, '')
        if (forbidden.test(basename))
          throw new Error(`Internal ${label} document is not publishable: ${path}`)
        if (entry.isDirectory())
          pending.push(path)
      }
    }
  }
}

function copyShell(outDir) {
  for (const name of ['.vitepress', 'public']) {
    const source = resolve(projectRoot, name)
    if (existsSync(source))
      cpSync(source, resolve(outDir, name), { recursive: true, force: true })
  }
  for (const name of ['vite.config.ts', 'env.d.ts']) {
    const source = resolve(projectRoot, name)
    if (existsSync(source))
      cpSync(source, resolve(outDir, name), { force: true })
  }
}

export async function syncAll({ generate = false, cwd = projectRoot } = {}) {
  const roots = resolveSourceRoots(process.env, cwd)
  const products = []
  for (const [product, manifestPath] of Object.entries(productManifests)) {
    const manifest = await loadManifest(roots[product], manifestPath)
    const routedManifest = withEntryDestinations(manifest, productEntryDestinations[product])
    const productManifest = product === 'vue' ? withVueHomepageAssets(routedManifest) : routedManifest
    if (product === 'vue') {
      productManifest.markdownReplacements = {
        ...productManifest.markdownReplacements,
        './guide/quickstart': '/guide/quickstart',
        './components/button': '/components/button',
      }
    }
    products.push({ sourceRoot: roots[product], manifest: productManifest })
  }
  for (const [product, manifestPath] of Object.entries(localManifests)) {
    const manifest = await importManifest(resolve(projectRoot, manifestPath))
    products.push({ sourceRoot: roots[product], manifest })
  }

  execFileSync(process.execPath, ['scripts/check-skills.mjs'], { cwd: roots.uniapp })

  if (generate) {
    const vueDocsRoot = resolve(roots.vue, 'apps/docs')
    execFileSync('pnpm', ['gen:api'], { cwd: vueDocsRoot, stdio: 'inherit' })
    execFileSync('pnpm', ['check:api-reference'], { cwd: vueDocsRoot, stdio: 'inherit' })
    execFileSync('pnpm', ['split-changelog'], { cwd: vueDocsRoot, stdio: 'inherit' })
  }

  const outDir = resolve(cwd, '.content')
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  copyShell(outDir)

  for (const { sourceRoot, manifest } of products)
    syncProduct({ sourceRoot, manifest, outDir, localRoot: projectRoot })
  // 更新日志的「高亮 → 文档锚点」只在站点侧写入，根 CHANGELOG.md 保持纯文本
  applyChangelogDocLinks(outDir)
  assertPublicContent(outDir)
  return outDir
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncAll({ generate: process.argv.includes('--generate') }).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
