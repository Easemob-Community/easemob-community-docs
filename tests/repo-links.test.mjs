import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const filename = '.vitepress/theme/components/DocsRepoLinks.vue'
const fileUrl = new URL(`../${filename}`, import.meta.url)

async function loadDocsContext() {
  const contextFilename = '.vitepress/theme/docs-context.ts'
  const source = readFileSync(new URL(`../${contextFilename}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

function readDescriptor() {
  assert.equal(existsSync(fileUrl), true, 'repository links component should exist')
  const { descriptor, errors } = parse(readFileSync(fileUrl, 'utf8'), { filename })
  assert.deepEqual(errors, [])
  return descriptor
}

async function renderRepoLinks(contributionUrl, variant = 'aside') {
  const descriptor = readDescriptor()
  const { code, errors } = compileTemplate({
    id: 'docs-repo-links',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(errors, [])

  const render = new Function('Vue', code)(Vue)
  const app = Vue.createSSRApp({
    setup: () => ({
      repositoryUrl: 'https://github.com/Easemob-Community/easemob-uikit-uniapp',
      contributionUrl,
      variant,
    }),
    render,
  })
  app.component('AppIcon', { render: () => Vue.h('span', { 'aria-hidden': 'true' }) })
  app.component('AppTooltip', { template: '<span><slot /></span>' })
  return renderToString(app)
}

test('contribution links pass the complete page to function edit patterns', async () => {
  const { getDocsContributionUrl } = await loadDocsContext()
  const page = { relativePath: 'guide/quickstart.md', filePath: 'guide/quickstart.md' }
  const editLink = {
    pattern: current => `https://github.com/Easemob-Community/easemob-uikit-vue/edit/main/apps/docs/${current.relativePath}`,
  }

  assert.equal(
    getDocsContributionUrl(page, editLink, {}),
    'https://github.com/Easemob-Community/easemob-uikit-vue/edit/main/apps/docs/guide/quickstart.md',
  )
})

test('contribution links replace path in string edit patterns with the page file path', async () => {
  const { getDocsContributionUrl } = await loadDocsContext()
  const page = { relativePath: 'vue/index.md', filePath: 'vue/index.md' }

  assert.equal(
    getDocsContributionUrl(page, { pattern: 'https://github.com/Easemob-Community/easemob-uikit-vue/edit/main/:path' }, {}),
    'https://github.com/Easemob-Community/easemob-uikit-vue/edit/main/vue/index.md',
  )
})

test('contribution links respect pages that disable editing', async () => {
  const { getDocsContributionUrl } = await loadDocsContext()
  const page = { relativePath: 'index.md', filePath: 'index.md' }
  const editLink = { pattern: 'https://github.com/Easemob-Community/easemob-community-docs/edit/main/:path' }

  assert.equal(getDocsContributionUrl(page, editLink, { editLink: false }), undefined)
  assert.equal(getDocsContributionUrl(page, undefined, {}), undefined)
})

test('repository navigation renders labeled external source and contribution links', async () => {
  const html = await renderRepoLinks('https://github.com/Easemob-Community/easemob-uikit-uniapp/edit/dev/docs/HOME.md')

  assert.match(html, /href="https:\/\/github\.com\/Easemob-Community\/easemob-uikit-uniapp"/)
  assert.match(html, /href="https:\/\/github\.com\/Easemob-Community\/easemob-uikit-uniapp\/edit\/dev\/docs\/HOME\.md"/)
  assert.equal(html.match(/target="_blank"/g)?.length, 2)
  assert.equal(html.match(/rel="noreferrer"/g)?.length, 2)
  assert.match(html, />GitHub<\/span>/)
  assert.match(html, />PR 更正文档<\/span>/)
})

test('repository navigation omits the contribution anchor when editing is disabled', async () => {
  const html = await renderRepoLinks(undefined)

  assert.match(html, />GitHub<\/span>/)
  assert.doesNotMatch(html, /PR 更正文档/)
  assert.equal(html.match(/<a\s/g)?.length, 1)
})
