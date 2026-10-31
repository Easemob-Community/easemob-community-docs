import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileTemplate, parse } from '@vue/compiler-sfc'
import * as Vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const root = new URL('../', import.meta.url)

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

test('portal manifest routes community.md into the built site', async () => {
  const { default: manifest } = await import('../portal.manifest.mjs')
  assert.equal(manifest.product, 'portal')
  assert.ok(
    manifest.entries.some(entry => entry.from === 'community.md' && entry.to === 'community.md' && entry.local),
    'portal manifest must ship the community portal page',
  )
})

test('community.md renders through the CommunityPortal component', () => {
  const markdown = read('community.md')
  assert.match(markdown, /^layout:\s*portal/m)
  assert.match(markdown, /<CommunityPortal\s*\/>/)
})

test('top navigation exposes the community portal sections as a dropdown', () => {
  const config = read('.vitepress/config.ts')
  const navItem = config.match(/\{[^{}]*text:\s*'社区',\s*items:\s*\[[\s\S]*?\]\s*,?\s*\}/)
  assert.ok(navItem, 'themeConfig.nav must include the 社区 dropdown item')
  const children = [...navItem[0].matchAll(/text:\s*'([^']+)'/g)].map(match => match[1])
  assert.deepEqual(children, ['社区', '热门文章', '视频教程', '开源项目'])
  assert.match(navItem[0], /link:\s*'\/community\.html#community-portal-articles'/)
  assert.match(navItem[0], /link:\s*'\/community\.html#community-portal-videos'/)
  assert.match(navItem[0], /link:\s*'\/community\.html#community-portal-projects'/)
  assert.ok(
    (navItem[0].match(/activeMatch:\s*'\/community'/g) ?? []).length === 3,
    'every community dropdown child must keep the /community activeMatch',
  )
})

test('theme registers the CommunityPortal component and layout renders it standalone', async () => {
  assert.match(read('.vitepress/theme/index.ts'), /CommunityPortal/)
  assert.match(read('.vitepress/theme/index.ts'), /CommunityDetail/)
  assert.match(read('.vitepress/theme/Layout.vue'), /layout === 'portal'/)

  const filename = '.vitepress/theme/components/community/CommunityPortal.vue'
  const { descriptor, errors } = parse(read(filename), { filename })
  assert.deepEqual(errors, [])
  const result = compileTemplate({
    id: 'community-portal',
    filename,
    source: descriptor.template.content,
    compilerOptions: { mode: 'function' },
  })
  assert.deepEqual(result.errors, [])
  const render = new Function('Vue', result.code)(Vue)
  const app = Vue.createSSRApp({ render })
  app.component('AppIcon', { props: ['name'], render: () => Vue.h('span', { 'aria-hidden': 'true' }) })
  const html = await renderToString(app)
  assert.match(html, /热门文章/)
  assert.match(html, /视频教程/)
  assert.match(html, /开源项目/)
})

test('checked-in community feed snapshot matches the normalized contract', () => {
  const feed = JSON.parse(read('.vitepress/theme/components/community/community-feed.json'))
  for (const key of ['articles', 'videos', 'projects']) {
    assert.ok(Array.isArray(feed[key]), `${key} must be an array`)
    assert.ok(feed[key].length > 0, `${key} must not be empty in the checked-in snapshot`)
    for (const item of feed[key])
      assert.equal(typeof item.link, 'string', `${key} item requires a link`)
  }
  for (const article of feed.articles) {
    assert.match(article.link, /^\/community\/article\/.+\.html$/)
    assert.equal(typeof article.title, 'string')
    assert.equal(typeof article.authorName, 'string')
  }
  for (const video of feed.videos) {
    assert.match(video.link, /^\/community\/video\/.+\.html$/)
    assert.equal(typeof video.cover, 'string')
    assert.equal(typeof video.duration, 'number')
  }
  for (const project of feed.projects) {
    assert.match(project.link, /^\/community\/project\/.+\.html$/)
    assert.ok(Array.isArray(project.tags))
  }
})

test('checked-in detail snapshot covers every feed item with in-site pages', () => {
  const feed = JSON.parse(read('.vitepress/theme/components/community/community-feed.json'))
  const details = JSON.parse(read('.vitepress/theme/components/community/community-details.json'))

  const sections = { articles: 'article', videos: 'video', projects: 'project' }
  for (const [feedKey, type] of Object.entries(sections)) {
    for (const item of feed[feedKey]) {
      const detail = details[`${type}/${item.id}`]
      assert.ok(detail, `${type}/${item.id} must exist in detail snapshot`)
      assert.equal(detail.type, type)
      assert.equal(detail.title, item.title)
      assert.equal(typeof detail.viewCount, 'number')
      if (type === 'article') {
        assert.equal(typeof detail.html, 'string')
        const leading = detail.html.trim().match(/^<h1[^>]*>([\s\S]*?)<\/h1>/)
        if (leading) {
          const headingText = leading[1].replace(/<[^>]*>/g, '').trim()
          assert.notEqual(headingText, detail.title, 'leading h1 duplicating the title must be dropped')
        }
        assert.ok(!/src="\//.test(detail.html), 'detail html asset urls must be absolute')
      }
      if (type === 'video') assert.equal(typeof detail.embedCode, 'string')
      if (type === 'project') assert.ok(Array.isArray(detail.repos))
    }
  }
})
