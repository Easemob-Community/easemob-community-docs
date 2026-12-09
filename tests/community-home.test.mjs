import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import ts from 'typescript'

const root = new URL('../', import.meta.url)

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

function compile(relativePath, id) {
  const filename = `.vitepress/theme/components/home/${relativePath}`
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const result = compileTemplate({
    id,
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(result.errors, [])
  return new Function('Vue', result.code)(Vue)
}

async function loadContent() {
  const { outputText } = ts.transpileModule(read('.vitepress/theme/components/home/home-content.ts'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}

function registerIcon(app) {
  app.component('AppIcon', { props: ['name'], render: () => Vue.h('span', { 'aria-hidden': 'true' }) })
  app.component('MotionConfig', { props: ['reducedMotion'], setup: (_, { slots }) => () => slots.default?.() })
  app.component('motion.a', { setup: (_, { slots, attrs }) => () => Vue.h('a', attrs, slots.default?.()) })
}

test('community home composes one main landmark and five ordered sections', async () => {
  const render = compile('CommunityHome.vue', 'community-home')
  const app = Vue.createSSRApp({ render })
  registerIcon(app)
  const sections = []
  for (const name of ['HomeHero', 'HomeEcosystem', 'HomeJourney', 'HomeSolutions', 'HomeCommunity']) {
    app.component(name, { render: () => Vue.h('section', { 'data-home-section': name }) })
    sections.push(name)
  }
  const html = await renderToString(app)

  assert.equal(html.match(/<main/g)?.length, 1)
  assert.equal(html.match(/data-home-section=/g)?.length, 5)
  const positions = sections.map(name => html.indexOf(`data-home-section="${name}"`))
  assert.deepEqual([...positions].sort((a, b) => a - b), positions)
})

test('hero presents the new product story, real actions and copyable install command', async () => {
  const { installCommand } = await loadContent()
  const render = compile('HomeHero.vue', 'home-hero')
  const app = Vue.createSSRApp({
    setup: () => ({ installCommand, shouldReduceMotion: false, copyStatus: '', copyInstallCommand() {} }),
    render,
  })
  registerIcon(app)
  app.component('HomeCodeShowcase', { render: () => Vue.h('div', { 'data-code-showcase': '' }) })
  const html = await renderToString(app)

  assert.match(html, /<h1[^>]*>[\s\S]*把实时连接，[\s\S]*带进每一个产品。[\s\S]*<\/h1>/)
  assert.match(html, /href="\/solutions\/"[^>]*>[\s\S]*查看解决方案/)
  assert.match(html, /href="\/guide\/quickstart"[^>]*>[\s\S]*快速接入 UIKit/)
  assert.match(html, /pnpm add @easemob-community\/uikit-im @easemob-community\/uikit-sdk-websdk5 pinia vue/)
  assert.match(html, /aria-label="复制安装命令"/)
  assert.match(html, /<code[^>]*tabindex="0"[^>]*aria-label="安装命令，可横向滚动"/)
  assert.match(html, /role="status"/)
  assert.match(html, /data-code-showcase/)
})

test('content data keeps the five ecosystems, three journeys and two real solutions', async () => {
  const { ecosystemCards, journeySteps, solutions } = await loadContent()

  assert.deepEqual(ecosystemCards.map(card => card.title), ['解决方案', 'Vue UIKit', 'uniApp UIKit', '音视频 CallKit', '社区代码生态'])
  assert.deepEqual(journeySteps.map(step => step.link), ['/solutions/', '/guide/quickstart', '/uniapp/guide/platform'])
  assert.deepEqual(solutions.map(solution => solution.link), ['/solutions/customer-service/', '/solutions/merchant-multi-role/'])
  assert.equal(ecosystemCards.find(card => card.title === '社区代码生态').link, 'https://github.com/Easemob-Community')
  assert.equal(ecosystemCards.find(card => card.title === '音视频 CallKit').link, '/callkit/')
  assert.deepEqual(ecosystemCards.find(card => card.title === 'uniApp UIKit').platforms, ['Android', 'iOS', '鸿蒙', 'H5', '微信小程序'])
  assert.deepEqual(ecosystemCards.find(card => card.title === '音视频 CallKit').platforms, ['Vue 3 Web', 'uni-app x', 'uni-app', 'Android', 'iOS'])
})

test('solutions use the real merchant image with intrinsic dimensions and lazy loading', async () => {
  const { solutions } = await loadContent()
  const render = compile('HomeSolutions.vue', 'home-solutions')
  const app = Vue.createSSRApp({ setup: () => ({ solutions }), render })
  registerIcon(app)
  app.component('HomeSectionHeading', { props: ['id', 'title'], render: props => Vue.h('h2', { id: props.id }, props.title) })
  const html = await renderToString(app)

  assert.match(html, /src="\/solutions\/merchant-multi-role\/role-conversation-overview.png"/)
  assert.match(html, /width="1440"/)
  assert.match(html, /height="1100"/)
  assert.match(html, /loading="lazy"/)
  assert.match(html, /alt="商家多角色会话的会话界面"/)
  assert.match(html, /智能客服/)
  assert.match(html, /商家多角色会话/)
})

test('portal frontmatter removes the default hero and features', () => {
  const index = read('index.md')

  assert.match(index, /layout:\s*home/)
  assert.match(index, /pageClass:\s*community-home/)
  assert.doesNotMatch(index, /^hero:/m)
  assert.doesNotMatch(index, /^features:/m)
})

test('layout mounts the complete portal only on the community home', async () => {
  const filename = '.vitepress/theme/Layout.vue'
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const compiled = compileTemplate({
    id: 'community-layout',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(compiled.errors, [])

  async function renderLayout(isCommunityHome) {
    const app = Vue.createSSRApp({
      setup: () => ({ isCommunityHome, isDocsLayout: false, hasDocsCategories: false, heroVersionText: '', frontmatter: { layout: 'home', hero: {} } }),
      render: new Function('Vue', compiled.code)(Vue),
    })
    app.component('Layout', {
      setup: (_, { slots }) => () => Vue.h('div', slots['home-hero-before']?.()),
    })
    for (const name of ['SiteHeader', 'DocsLayout', 'Content', 'DocsBreadcrumb', 'DocsHeroInfo', 'CheckUpdates', 'BackToTop']) {
      app.component(name, { render: () => Vue.h('div') })
    }
    app.component('CommunityHome', { render: () => Vue.h('main', { 'data-community-home': '' }) })
    return renderToString(app)
  }

  assert.match(await renderLayout(true), /data-community-home/)
  assert.doesNotMatch(await renderLayout(false), /data-community-home/)
})

test('home styles provide fluid layouts, safe motion and theme-aware surfaces', () => {
  const style = read('.vitepress/theme/styles/home.css')
  const entry = read('.vitepress/theme/style.css')
  const tokens = read('.vitepress/theme/styles/tokens.css')

  assert.match(entry, /@import\s+['"]\.\/styles\/home\.css['"]\s*;/)
  assert.match(style, /grid-template-columns:\s*repeat\(12,\s*minmax\(0,\s*1fr\)\)/)
  assert.match(style, /font-size:\s*clamp\(/)
  assert.match(style, /min-inline-size:\s*0/)
  assert.match(style, /\.home-hero__container\s*\{[^}]*inline-size:\s*min\(calc\(100% - 48px\),\s*1280px\)/s)
  assert.match(style, /\.home-hero__container\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*0\.8fr\)\s*minmax\(520px,\s*1\.2fr\)/s)
  assert.match(style, /\.home-hero__container\s*\{[^}]*gap:\s*clamp\(2rem,\s*4vw,\s*4rem\)/s)
  assert.match(style, /aspect-ratio:/)
  assert.doesNotMatch(style, /100vw/)
  assert.doesNotMatch(style, /grid-auto-flow:\s*dense/)
  assert.doesNotMatch(style, /grid-row:\s*span\s*2/)
  assert.match(style, /@supports\s*\(animation-timeline:\s*view\(\)\)/)
  assert.match(style, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/)
  assert.match(style, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  assert.match(tokens, /--home-content-width:/)
  assert.match(tokens, /\.dark\s*\{[^}]*--home-card-bg:/s)
})

function hslToRgb(value) {
  const [hue, saturation, lightness] = value.match(/[\d.]+/g).map(Number)
  const s = saturation / 100
  const l = lightness / 100
  const a = s * Math.min(l, 1 - l)
  const channel = n => {
    const k = (n + hue / 30) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [channel(0), channel(8), channel(4)]
}

function luminance(rgb) {
  return rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
}

function contrast(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

function hslToken(block, name) {
  const match = block.match(new RegExp(`${name}:\\s*hsl\\(([^)]+)\\)`))
  assert.ok(match, `${name} should be an HSL token`)
  return hslToRgb(match[1])
}

test('primary actions and the light hero gradient meet text contrast requirements', () => {
  const tokens = read('.vitepress/theme/styles/tokens.css')
  const style = read('.vitepress/theme/styles/home.css')
  const root = tokens.match(/:root\s*\{([\s\S]*?)\n\}/)[1]
  const dark = tokens.match(/\.dark\s*\{([\s\S]*?)\n\}/)[1]

  for (const [theme, block] of [['light', root], ['dark', dark]]) {
    const text = hslToken(block, '--home-button-primary-text')
    for (const name of ['--home-button-primary-bg', '--home-button-primary-hover']) {
      assert.ok(contrast(text, hslToken(block, name)) >= 4.5, `${theme} ${name} should reach 4.5:1`)
    }
  }

  assert.ok(contrast(hslToken(root, '--home-accent-cyan'), hslToRgb('0 0% 100%')) >= 3, 'light hero gradient should reach 3:1')
  assert.match(style, /\.home-button--primary\s*\{[^}]*background:\s*var\(--home-button-primary-bg\)/s)
  assert.match(style, /\.home-button--primary\s*\{[^}]*color:\s*var\(--home-button-primary-text\)/s)
})
