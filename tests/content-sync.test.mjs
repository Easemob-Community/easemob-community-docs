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
  withEntryDestinations,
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
    callkit: resolve(cwd, '../easemob-uikit-callkit'),
    solutions: resolve(cwd, '../easemob-customer-service'),
  })
  assert.deepEqual(resolveSourceRoots({ VUE_UIKIT_ROOT: '/repos/vue', UNIAPP_UIKIT_ROOT: '/repos/uni', CALLKIT_UIKIT_ROOT: '/repos/callkit', CUSTOMER_SERVICE_ROOT: '/repos/cs' }, cwd), {
    vue: '/repos/vue',
    uniapp: '/repos/uni',
    callkit: '/repos/callkit',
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

test('product sync publishes uniApp component image assets to the public directory', t => {
  const root = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(join(root, 'docs/assets/shots/android'), { recursive: true })
  writeFileSync(join(root, 'docs/assets/shots/android/phone.webp'), 'image')
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0"}')

  syncProduct({
    sourceRoot: root,
    manifest: manifest([{ from: 'docs/assets', to: 'uniapp/guide/assets' }]),
    outDir,
  })

  assert.equal(readFileSync(join(outDir, 'uniapp/guide/assets/shots/android/phone.webp'), 'utf8'), 'image')
  assert.equal(readFileSync(join(outDir, 'public/uniapp/guide/assets/shots/android/phone.webp'), 'utf8'), 'image')
})

test('Vue homepage hero image is published at its frontmatter URL', async t => {
  const { withVueHomepageAssets } = await import('../scripts/sync-content.mjs')
  const root = fixture(t)
  const outDir = join(root, 'out')
  mkdirSync(join(root, 'apps/docs/guide/images/overview'), { recursive: true })
  writeFileSync(join(root, 'apps/docs/guide/images/overview/main.png'), 'hero image')
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0"}')
  const productManifest = {
    ...manifest([{ from: 'apps/docs/guide/images/overview/main.png', to: 'guide/images/overview/main.png' }]),
    product: 'vue',
  }
  const originalEntries = structuredClone(productManifest.entries)

  const routedManifest = withVueHomepageAssets(productManifest)
  syncProduct({ sourceRoot: root, manifest: routedManifest, outDir })

  assert.equal(readFileSync(join(outDir, 'guide/images/overview/main.png'), 'utf8'), 'hero image')
  assert.equal(readFileSync(join(outDir, 'public/guide/images/overview/main.png'), 'utf8'), 'hero image')
  assert.deepEqual(productManifest.entries, originalEntries)
})

test('product sync resolves local entries from the portal root', t => {
  const root = fixture(t)
  const remoteRoot = join(root, 'remote')
  const localRoot = join(root, 'portal')
  const outDir = join(root, 'out')
  mkdirSync(join(remoteRoot, 'docs'), { recursive: true })
  mkdirSync(join(localRoot, 'solutions'), { recursive: true })
  writeFileSync(join(remoteRoot, 'package.json'), '{"version":"1.0.0"}')
  writeFileSync(join(remoteRoot, 'docs/remote.md'), 'remote guide')
  writeFileSync(join(localRoot, 'solutions/local.md'), 'local guide')
  const productManifest = manifest([
    { from: 'docs/remote.md', to: 'solutions/remote.md' },
    { from: 'solutions/local.md', to: 'solutions/local.md', local: true },
  ])

  syncProduct({ sourceRoot: remoteRoot, localRoot, manifest: productManifest, outDir })

  assert.equal(readFileSync(join(outDir, 'solutions/remote.md'), 'utf8'), 'remote guide')
  assert.equal(readFileSync(join(outDir, 'solutions/local.md'), 'utf8'), 'local guide')
})

test('product sync requires localRoot for local entries', t => {
  const root = fixture(t)
  const productManifest = manifest([
    { from: 'solutions/local.md', to: 'solutions/local.md', local: true },
  ])
  writeFileSync(join(root, 'package.json'), '{"version":"1.0.0"}')

  assert.throws(
    () => syncProduct({
      sourceRoot: root,
      manifest: productManifest,
      outDir: join(root, 'out'),
    }),
    /localRoot is required for local content/,
  )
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

test('public content check rejects internal uniApp and CallKit planning and status documents', t => {
  const root = fixture(t)
  mkdirSync(join(root, 'uniapp'), { recursive: true })
  writeFileSync(join(root, 'uniapp', 'STATUS.md'), 'internal')
  assert.throws(() => assertPublicContent(root), /Internal uniApp document is not publishable/)

  const callkitRoot = fixture(t)
  mkdirSync(join(callkitRoot, 'callkit'), { recursive: true })
  writeFileSync(join(callkitRoot, 'callkit', 'PLAN.md'), 'internal')
  assert.throws(() => assertPublicContent(callkitRoot), /Internal CallKit document is not publishable/)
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

test('manifest validation rejects uniApp and CallKit whole-directory sources', () => {
  assert.throws(
    () => assertSafeManifest(manifest([{ from: 'docs/', to: 'uniapp' }])),
    /explicit public allowlist/,
  )
  assert.throws(
    () => assertSafeManifest({ ...manifest([{ from: 'docs/', to: 'callkit' }]), product: 'callkit' }),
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

test('entry destination overrides relocate only the selected product homepage', () => {
  const productManifest = manifest([
    { from: 'apps/docs/index.md', to: 'index.md' },
    { from: 'apps/docs/guide', to: 'guide' },
  ])
  const originalEntries = structuredClone(productManifest.entries)

  const routed = withEntryDestinations(productManifest, { 'index.md': 'vue/index.md' })

  assert.deepEqual(routed.entries.map(entry => entry.to), ['vue/index.md', 'guide'])
  assert.deepEqual(productManifest.entries, originalEntries)
  assert.notEqual(routed, productManifest)
})

test('repo portal manifest owns the local community homepage', async () => {
  const { default: portalManifest } = await import('../portal.manifest.mjs')

  assertSafeManifest(portalManifest)
  assert.equal(portalManifest.product, 'portal')
  assert.deepEqual(portalManifest.versionFiles, {})
  assert.deepEqual(portalManifest.entries, [
    { from: 'index.md', to: 'index.md', local: true },
    { from: 'community.md', to: 'community.md', local: true },
    { from: 'source.md', to: 'source.md', local: true },
  ])
})

test('repo solutions manifest keeps customer service routes and declares independent local solutions', async () => {
  const { default: solutionsManifest } = await import('../solutions.manifest.mjs')
  assertSafeManifest(solutionsManifest)
  assert.equal(solutionsManifest.product, 'solutions')
  assert.deepEqual(solutionsManifest.versionFiles, {})

  const remoteEntries = solutionsManifest.entries.filter(entry => !entry.local)
  assert.deepEqual(remoteEntries.map(entry => entry.to), [
    'solutions/customer-service/index.md',
    'solutions/customer-service/product-design.md',
    'solutions/customer-service/server.md',
    'solutions/customer-service/web-visitor.md',
    'solutions/customer-service/console.md',
    'solutions/customer-service/mobile-flutter.md',
    'solutions/customer-service/api-database.md',
    'solutions/customer-service/deployment.md',
  ])
  for (const entry of remoteEntries)
    assert.ok(entry.from.startsWith('easemob-customer-docs/'), `unexpected source: ${entry.from}`)

  const localEntries = solutionsManifest.entries.filter(entry => entry.local)
  assert.deepEqual(localEntries.map(entry => [entry.from, entry.to]), [
    ['solutions/index.md', 'solutions/index.md'],
    ['solutions/merchant-multi-role/index.md', 'solutions/merchant-multi-role/index.md'],
    ['solutions/livestream-multi-chatroom/index.md', 'solutions/livestream-multi-chatroom/index.md'],
    ['solutions/private-live/index.md', 'solutions/private-live/index.md'],
  ])
  for (const entry of localEntries)
    assert.equal(entry.editUrlBase, 'https://github.com/Easemob-Community/easemob-community-docs/edit/main/')
  assert.equal(solutionsManifest.editUrlBase, 'https://github.com/Easemob-Community/easemob-customer-service/edit/main/')

  assert.deepEqual(solutionsManifest.navItem, {
    text: '解决方案',
    link: '/solutions/',
    activeMatch: '^/solutions/',
  })
  assert.deepEqual(solutionsManifest.sidebar.map(group => group.text), [
    '解决方案总览',
    '智能客服（客户全场景方案）',
    '商家多角色会话',
    '直播方案',
  ])
  assert.deepEqual(solutionsManifest.sidebar[2].items, [
    { text: '技术方案', link: '/solutions/merchant-multi-role/' },
  ])
  assert.deepEqual(solutionsManifest.sidebar[3].items, [
    { text: '单直播间多聊天室直播', link: '/solutions/livestream-multi-chatroom/' },
    { text: '私域直播', link: '/solutions/private-live/' },
  ])
})

test('private live solution covers verified easemob essentials', () => {
  const content = readFileSync(
    new URL('../solutions/private-live/index.md', import.meta.url),
    'utf8',
  )
  for (const text of [
    'ChatClient.init',
    'client.login',
    'onAllMemberMuteStateChanged',
    'chatroom_msg_level',
    'POST /{org}/{app}/messages/chatrooms',
    '5 KB',
    '100 次/秒',
    'agora-fls-sdk',
    'moderation/txt/check',
    'setConsoleLogEnabled',
  ])
    assert.ok(content.includes(text), `missing private live essential: ${text}`)
})

test('livestream multi-chatroom solution covers routing, rate limit and moderation essentials', () => {
  const content = readFileSync(
    new URL('../solutions/livestream-multi-chatroom/index.md', import.meta.url),
    'utf8',
  )
  for (const text of ['主', '副', '20 条/秒', '消息优先级', '节流', '弱网', '内容审核'])
    assert.ok(content.includes(text), `missing livestream essential: ${text}`)
})

test('livestream multi-chatroom overview references published flow image', () => {
  const content = readFileSync(
    new URL('../solutions/livestream-multi-chatroom/index.md', import.meta.url),
    'utf8',
  )
  assert.ok(content.includes('<a href="/solutions/livestream-multi-chatroom/multi-chatroom-flow.png" target="_blank" rel="noreferrer" aria-label="查看双聊天室业务流程高清大图">'))
  assert.match(content, /<img src="\/solutions\/livestream-multi-chatroom\/multi-chatroom-flow\.png" alt="双聊天室业务流程/)
  assert.ok(content.includes('点击图片查看高清大图'))
  const image = readFileSync(
    new URL('../public/solutions/livestream-multi-chatroom/multi-chatroom-flow.png', import.meta.url),
  )
  assert.ok(image.length > 10000)
})

test('merchant multi-role solution retains group notification and receipt boundaries', () => {
  const content = readFileSync(
    new URL('../solutions/merchant-multi-role/index.md', import.meta.url),
    'utf8',
  )
  for (const text of ['推送标题', '免打扰', '群消息已读回执', '控制台'])
    assert.ok(content.includes(text), `missing notification or receipt boundary: ${text}`)
})

test('merchant multi-role overview references published desktop and mobile images', () => {
  const content = readFileSync(
    new URL('../solutions/merchant-multi-role/index.md', import.meta.url),
    'utf8',
  )
  assert.ok(content.includes('<a href="/solutions/merchant-multi-role/role-conversation-overview.png" target="_blank" rel="noreferrer" aria-label="查看商家多角色会话方案总览高清大图">'))
  assert.ok(content.includes('<source media="(max-width: 768px)" srcset="/solutions/merchant-multi-role/role-conversation-overview-mobile.png">'))
  assert.match(content, /<img src="\/solutions\/merchant-multi-role\/role-conversation-overview\.png" alt="商家多角色会话方案总览/)
  assert.ok(content.includes('点击图片查看高清大图'))
  for (const name of ['role-conversation-overview.png', 'role-conversation-overview-mobile.png']) {
    const image = readFileSync(
      new URL(`../public/solutions/merchant-multi-role/${name}`, import.meta.url),
    )
    assert.ok(image.length > 10000)
  }
})

test('uniApp Agent Skills docs are generated and current', async () => {
  const roots = resolveSourceRoots()
  const { pathToFileURL } = await import('node:url')
  const generatorUrl = pathToFileURL(resolve(roots.uniapp, 'scripts/sync-skills-docs.mjs'))
  const { syncSkillsDocs } = await import(generatorUrl)
  const outputs = syncSkillsDocs({ check: true })

  assert.equal(outputs.length, 9)
  assert.ok(outputs.some(file => file.endsWith('docs/GUIDE-AGENT-SKILLS.md')))
  assert.ok(outputs.some(file => file.endsWith('docs/SKILLS-INTEGRATION.md')))
})

test('uniApp manifest publishes Agent Skills pages with source edit links', async () => {
  const roots = resolveSourceRoots()
  const manifest = await loadManifest(roots.uniapp, 'docs/docs.manifest.mjs')
  const expected = {
    'docs/GUIDE-AGENT-SKILLS.md': ['uniapp/guide/agent-skills.md', 'skills/README.md'],
    'docs/SKILLS-INTEGRATION.md': ['uniapp/guide/skills-integration.md', 'skills/em-host-integration/SKILL.md'],
    'docs/SKILLS-CONVERSATION-CHAT.md': ['uniapp/guide/skills-conversation-chat.md', 'skills/em-host-conversation-chat/SKILL.md'],
    'docs/SKILLS-CONTACTS-GROUPS.md': ['uniapp/guide/skills-contacts-groups.md', 'skills/em-host-contacts-groups/SKILL.md'],
    'docs/SKILLS-BUSINESS-EXTENSION.md': ['uniapp/guide/skills-business-extension.md', 'skills/em-host-business-extension/SKILL.md'],
    'docs/SKILLS-AI-STREAM.md': ['uniapp/guide/skills-ai-stream.md', 'skills/em-host-ai-stream/SKILL.md'],
    'docs/SKILLS-THEME-I18N.md': ['uniapp/guide/skills-theme-i18n.md', 'skills/em-host-theme-i18n/SKILL.md'],
    'docs/SKILLS-MP-SUBPACKAGE.md': ['uniapp/guide/skills-mp-subpackage.md', 'skills/em-host-mp-subpackage/SKILL.md'],
    'docs/SKILLS-TROUBLESHOOTING.md': ['uniapp/guide/skills-troubleshooting.md', 'skills/em-host-troubleshooting/SKILL.md'],
  }

  for (const [source, [destination, editSource]] of Object.entries(expected)) {
    assert.ok(manifest.entries.some(entry => entry.from === source && entry.to === destination), `missing ${destination}`)
    assert.equal(
      manifest.locale.themeConfig.editLink.pattern({ relativePath: destination }),
      `https://github.com/Easemob-Community/easemob-uikit-uniapp/edit/dev/${editSource}`,
    )
  }
})

test('content sync stops when uniApp Skill docs are stale', async t => {
  const cwd = fixture(t)
  const vueRoot = join(cwd, 'vue')
  const uniappRoot = join(cwd, 'uniapp')
  const callkitRoot = join(cwd, 'callkit')
  for (const [root, product, manifestDir] of [
    [vueRoot, 'vue', 'apps/docs'],
    [uniappRoot, 'uniapp', 'docs'],
    [callkitRoot, 'callkit', 'docs'],
  ]) {
    mkdirSync(join(root, manifestDir), { recursive: true })
    writeFileSync(
      join(root, manifestDir, 'docs.manifest.mjs'),
      `export default { product: '${product}', entries: [], versionFiles: {} }`,
    )
  }
  mkdirSync(join(vueRoot, 'apps/docs/guide/images/overview'), { recursive: true })
  writeFileSync(join(vueRoot, 'apps/docs/guide/images/overview/main.png'), 'image')
  mkdirSync(join(uniappRoot, 'scripts'), { recursive: true })
  writeFileSync(
    join(uniappRoot, 'scripts/check-skills.mjs'),
    "console.error('stale Skills docs'); process.exit(1)",
  )
  const previousVueRoot = process.env.VUE_UIKIT_ROOT
  const previousUniappRoot = process.env.UNIAPP_UIKIT_ROOT
  const previousCallkitRoot = process.env.CALLKIT_UIKIT_ROOT
  const previousCustomerRoot = process.env.CUSTOMER_SERVICE_ROOT
  process.env.VUE_UIKIT_ROOT = vueRoot
  process.env.UNIAPP_UIKIT_ROOT = uniappRoot
  process.env.CALLKIT_UIKIT_ROOT = callkitRoot
  process.env.CUSTOMER_SERVICE_ROOT = resolveSourceRoots().solutions
  t.after(() => {
    if (previousVueRoot === undefined) delete process.env.VUE_UIKIT_ROOT
    else process.env.VUE_UIKIT_ROOT = previousVueRoot
    if (previousUniappRoot === undefined) delete process.env.UNIAPP_UIKIT_ROOT
    else process.env.UNIAPP_UIKIT_ROOT = previousUniappRoot
    if (previousCallkitRoot === undefined) delete process.env.CALLKIT_UIKIT_ROOT
    else process.env.CALLKIT_UIKIT_ROOT = previousCallkitRoot
    if (previousCustomerRoot === undefined) delete process.env.CUSTOMER_SERVICE_ROOT
    else process.env.CUSTOMER_SERVICE_ROOT = previousCustomerRoot
  })
  const { syncAll } = await import('../scripts/sync-content.mjs')

  await assert.rejects(syncAll({ cwd }), error => {
    assert.match(String(error), /stale Skills docs/)
    return true
  })
})

test('CallKit manifest publishes all three platform tracks with accurate edit links and no SDK 4 references', async () => {
  const roots = resolveSourceRoots()
  const callkitManifest = await loadManifest(roots.callkit, 'docs/docs.manifest.mjs')
  assert.equal(callkitManifest.product, 'callkit')

  for (const entry of callkitManifest.entries) {
    const editUrl = callkitManifest.locale.themeConfig.editLink.pattern({ relativePath: entry.to })
    assert.equal(
      editUrl,
      `https://github.com/Easemob-Community/easemob-uikit-callkit/edit/dev/${entry.from}`,
    )
    const content = readFileSync(resolve(roots.callkit, entry.from), 'utf8')
    assert.doesNotMatch(content, /SDK\s*4|websdk@4|callkit-vue3(?!-v5)/i, `${entry.from} should not mention SDK 4`)
  }
})
