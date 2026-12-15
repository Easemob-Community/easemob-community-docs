import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { createMarkdownRenderer, resolveConfig } from 'vitepress'

const config = await resolveConfig('.content', 'serve', 'production')
const distDir = resolve(process.argv[2] ?? config.outDir)
// Count authored demos independently of the generated HTML, where ClientOnly can emit no markup.
const markdown = await createMarkdownRenderer(config.srcDir, config.markdown)
const demoPages = []
for (const page of config.pages) {
  const source = await readFile(resolve(config.srcDir, page), 'utf8')
  const tokens = markdown.parse(source, {})
  const htmlTokens = tokens.flatMap(token => {
    if (token.type === 'html_block' || token.type === 'html_inline') return [token.content]
    return (token.children ?? []).filter(child => child.type === 'html_inline').map(child => child.content)
  })
  const demos = htmlTokens.flatMap(html => html.match(/<demo(?=[\s/>])(?:[^"'>]|"[^"]*"|'[^']*')*>/g) ?? [])
    // The plugin renders raw demos as source code without an interactive preview.
    .filter(tag => !/\sraw(?=[\s=/>])/.test(tag.replace(/"[^"]*"|'[^']*'/g, '')))
  if (demos.length) {
    demoPages.push({
      route: (config.rewrites.map[page] ?? page).replace(/\.md$/, '.html'),
      count: demos.length,
    })
  }
}

const messageListRoute = 'components/message-list.html'
assert(demoPages.some(({ route }) => route === messageListRoute), '未找到消息状态演示，请检查同步后的文档。')

const previewServer = await preview({
  configFile: false,
  appType: 'mpa',
  base: config.site.base,
  build: { outDir: distDir },
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
})

const { port } = previewServer.httpServer.address()
const baseUrl = new URL(config.site.base, `http://127.0.0.1:${port}`)
let browser
try {
  browser = await chromium.launch()
  const failures = []
  const remaining = demoPages.values()
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const demoPage of remaining) {
      try {
        await checkPage(browser, demoPage)
      }
      catch (error) {
        failures.push(`${demoPage.route}\n  ${error.message}`)
      }
    }
  }))
  if (failures.length) {
    throw new Error(`演示检查失败（${failures.length} 页）\n${failures.sort().join('\n')}`)
  }
  const demoCount = demoPages.reduce((total, page) => total + page.count, 0)
  console.log(`演示检查通过：${demoPages.length} 页、${demoCount} 个演示，发送状态和群已读交互正常。`)
}
finally {
  try {
    await browser?.close()
  }
  finally {
    await new Promise(resolve => previewServer.httpServer.close(resolve))
  }
}

async function checkPage(browser, { route, count }) {
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    const text = message.text()
    if (message.type() === 'error' && text.startsWith('[docs demo]')) errors.push(text.split('\n', 1)[0])
  })

  try {
    // Keep the release check independent of analytics, external assets, and backend availability.
    await page.route('**/*', route => new URL(route.request().url()).origin === baseUrl.origin ? route.continue() : route.abort())
    const response = await page.goto(new URL(route, baseUrl).href, { waitUntil: 'domcontentloaded' })
    assert(response?.ok(), `页面响应 ${response?.status() ?? '缺失'}`)

    const outcome = await page.waitForFunction(expected => {
      const error = document.querySelector('.vp-doc .demo-block-error')
      if (error) return { error: error.textContent.trim() }
      const demos = [...document.querySelectorAll('.vp-doc .code-box-demo')]
      const visible = demos.filter(demo => {
        const { width, height } = demo.getBoundingClientRect()
        return width > 0 && height > 0 && (demo.children.length || demo.textContent.trim())
      }).length
      return visible >= expected ? { visible } : null
    }, count)
    const result = await outcome.jsonValue()
    assert(!result.error, result.error)

    if (route === messageListRoute) {
      const demo = page.locator('.vp-doc .code-box').filter({ has: page.locator('.playground__stage') })
      await demo.getByRole('button', { name: '发送失败', exact: true }).click()
      await demo.locator('.message-bubble-wrapper__status-item--failed').waitFor({ state: 'visible' })
      await demo.locator('.docs-config-panel__item').filter({ hasText: '群已读回执' }).getByRole('checkbox').check()
      await demo.locator('.message-bubble-wrapper__group-read').getByText('5', { exact: true }).waitFor({ state: 'visible' })
    }
    assert.equal(errors.length, 0, errors.join('\n'))
  }
  catch (error) {
    const previews = await page.locator('.vp-doc .code-box').evaluateAll(blocks => blocks.map(block => {
      const body = block.querySelector('.code-box-demo')
      return `${block.id}: ${body?.children.length || body?.textContent.trim() ? '有预览内容' : '预览为空'}`
    }))
    throw new Error([`预期 ${count} 个演示。${error.message}`, ...previews, ...errors].join('\n  '), { cause: error })
  }
  finally {
    await page.close()
  }
}
