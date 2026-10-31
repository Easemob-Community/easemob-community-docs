import assert from 'node:assert/strict'
import test from 'node:test'
import {
  absolutizeCommunityUrl,
  buildDetailPages,
  normalizeDetail,
  normalizeFeed,
} from '../scripts/sync-community-content.mjs'

const rawArticles = {
  count: 2,
  list: [
    {
      id: '10010000000000291',
      created_at: 1792070536,
      title: '环信实时互动套件 - 限时优惠 99 元',
      url_title: 'huan-xin-shi-shi-hu-dong-tao-jian-xian-shi-you-hui-yuan',
      author_name: '环子',
      author_avatar: '/community/uploads/avatar/5UaU3RzfwpS.png',
      description: '&lt;p style=&quot;color: rgb(0, 0, 0);&quot;&gt;环信 IM+RTC 一体化实时互动套件。&lt;/p&gt;',
      view_count: 132,
    },
    {
      id: '10010000000000001',
      created_at: 0,
      title: '无头像文章',
      url_title: 'no-avatar',
      author_name: '',
      author_avatar: '',
      description: '&amp;lt;h3 data-id=&amp;quot;heading-0&amp;quot;&amp;gt;双重转义标题&amp;lt;/h3&amp;gt;正文内容',
      view_count: 0,
    },
    {
      id: '10010000000000002',
      created_at: 0,
      title: '残损标签文章',
      url_title: 'broken-tag',
      author_name: '',
      author_avatar: '',
      description: '&lt;h3 style=&quot;box-sizing: border-box; font-family: &amp;qu',
      view_count: 0,
    },
  ],
}

const rawVideos = {
  count: 1,
  list: [
    {
      id: 'N1s4',
      title: '公开课35期-小程序直播',
      cover: '/uploads/video/20181113/a.jpg',
      author_name: '袁灿',
      duration: 3725,
      view_count: 89,
    },
  ],
}

const rawProjects = {
  count: 1,
  list: [
    {
      id: 'C162',
      title: '环信Server SDK—Go语言版本',
      description: '使用Go语言高效封装的环信 IM 的 Server API 接口',
      cover: '/community/uploads/project/5MXMFtSCf1G.png',
      repo_url: { gitee: 'https://gitee.com/org/repo', github: 'https://github.com/org/repo' },
      tags: [{ display_name: 'SDK' }, { display_name: 'Go' }],
    },
  ],
}

test('normalizeFeed builds static links from community branch API payloads', () => {
  const feed = normalizeFeed({ articles: rawArticles, videos: rawVideos, projects: rawProjects })

  assert.equal(feed.articles.length, 3)
  assert.equal(feed.articles[0].link, '/community/article/10010000000000291.html')
  assert.equal(feed.articles[0].authorAvatar, 'https://www.easemob.com/community/uploads/avatar/5UaU3RzfwpS.png')
  assert.equal(feed.articles[0].description, '环信 IM+RTC 一体化实时互动套件。')
  assert.equal(feed.articles[0].publishedAt, '2026-10-15')
  assert.equal(feed.articles[1].authorAvatar, '')
  assert.equal(feed.articles[1].description, '双重转义标题 正文内容')
  assert.equal(feed.articles[1].publishedAt, '')
  assert.equal(feed.articles[2].description, '')

  assert.equal(feed.videos.length, 1)
  assert.equal(feed.videos[0].link, '/community/video/N1s4.html')
  assert.equal(feed.videos[0].cover, 'https://www.easemob.com/community/uploads/video/20181113/a.jpg')
  assert.equal(feed.videos[0].duration, 3725)

  assert.equal(feed.projects.length, 1)
  assert.equal(feed.projects[0].link, '/community/project/C162.html')
  assert.equal(feed.projects[0].repo, 'https://github.com/org/repo')
  assert.deepEqual(feed.projects[0].tags, ['SDK', 'Go'])
})

test('absolutizeCommunityUrl only prefixes root-relative URLs', () => {
  assert.equal(absolutizeCommunityUrl('/uploads/a.png'), 'https://www.easemob.com/community/uploads/a.png')
  assert.equal(absolutizeCommunityUrl('/community/uploads/a.png'), 'https://www.easemob.com/community/uploads/a.png')
  assert.equal(absolutizeCommunityUrl('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png')
  assert.equal(absolutizeCommunityUrl(''), '')
  assert.equal(absolutizeCommunityUrl(undefined), '')
})

test('normalizeFeed tolerates empty or malformed payloads', () => {
  const feed = normalizeFeed({})
  assert.deepEqual(feed, { generatedAt: feed.generatedAt, articles: [], videos: [], projects: [] })

  const malformed = normalizeFeed({ articles: { list: null }, videos: { list: 'x' }, projects: null })
  assert.deepEqual(malformed.articles, [])
  assert.deepEqual(malformed.videos, [])
  assert.deepEqual(malformed.projects, [])
})

test('normalizeDetail prepares in-site article, video and project details', () => {
  const article = normalizeDetail('article', {
    id: '10010000000000291',
    title: '环信实时互动套件',
    description: '&lt;p&gt;摘要&lt;/p&gt;',
    author_name: '环子',
    author_avatar: '/community/uploads/avatar/a.png',
    create_time: 1792070536,
    view_count: 132,
    tags: [{ display_name: '内容精选' }],
    html: '<h1>环信实时互动套件</h1>\n<p><img src="/community/uploads/post/b.png"></p><p>正文</p>',
  })
  assert.equal(article.type, 'article')
  assert.equal(article.publishedAt, '2026-10-15')
  assert.match(article.html, /^\s*<p>/, 'duplicate leading h1 must be dropped')
  assert.ok(article.html.includes('src="https://www.easemob.com/community/uploads/post/b.png"'))
  assert.deepEqual(article.tags, ['内容精选'])
  assert.equal(article.authorAvatar, 'https://www.easemob.com/community/uploads/avatar/a.png')

  const articleNoDup = normalizeDetail('article', {
    id: '2',
    title: '不同标题',
    html: '<h1>章节标题</h1><p>正文</p>',
  })
  assert.ok(articleNoDup.html.startsWith('<h1>章节标题</h1>'), 'non-title leading h1 must be kept')

  const video = normalizeDetail('video', {
    id: 'N1s4',
    title: '公开课35期-小程序直播',
    duration: 3725,
    code: '<iframe src="https://v.qq.com/txp/iframe/player.html"></iframe>',
    external_link: '',
    content: '课程介绍第一段\n\n第二段',
  })
  assert.equal(video.embedCode.includes('iframe'), true)
  assert.deepEqual(video.intro, '课程介绍第一段\n\n第二段')

  const project = normalizeDetail('project', {
    id: 'C162',
    title: '环信Server SDK—Go语言版本',
    repo_url: { github: 'https://github.com/org/repo', gitee: 'https://gitee.com/org/repo' },
    content: '项目正文',
  })
  assert.deepEqual(project.repos, [
    { label: 'GitHub', url: 'https://github.com/org/repo' },
    { label: 'Gitee', url: 'https://gitee.com/org/repo' },
  ])
  assert.equal(project.body, '项目正文')
})

test('buildDetailPages emits portal markdown stubs for every detail', () => {
  const details = {
    'article/1': normalizeDetail('article', { id: '1', title: '带"引号"标题: 与冒号', html: '<p>x</p>' }),
    'video/N1': normalizeDetail('video', { id: 'N1', title: '视频', code: '<iframe></iframe>' }),
    'project/C1': normalizeDetail('project', { id: 'C1', title: '项目', description: '简述', repo_url: {} }),
  }
  const pages = buildDetailPages(details)
  assert.deepEqual(pages.map(page => page.path), [
    'community/article/1.md',
    'community/video/N1.md',
    'community/project/C1.md',
  ])
  for (const page of pages) {
    assert.match(page.markdown, /^---\nlayout: portal\ntitle: ".*"\n/m)
    assert.ok(page.markdown.includes('<CommunityDetail />'))
  }
  assert.ok(pages[0].markdown.includes('title: "带\\"引号\\"标题: 与冒号"'))
})
