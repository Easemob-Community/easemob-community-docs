import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const COMMUNITY_ORIGIN = 'https://www.easemob.com'
export const COMMUNITY_API_BASE = process.env.COMMUNITY_API_BASE || `${COMMUNITY_ORIGIN}/community/answer/api/v1`
export const FEED_PATH = fileURLToPath(new URL('../.vitepress/theme/components/community/community-feed.json', import.meta.url))

const ENDPOINTS = {
  articles: `${COMMUNITY_API_BASE}/content/page?content_type=2&order=hot&page=1&page_size=10`,
  videos: `${COMMUNITY_API_BASE}/video/page?order=hot&page=1&page_size=8`,
  projects: `${COMMUNITY_API_BASE}/project/page?order=hot&page=1&page_size=8`,
}

const DETAIL_ENDPOINTS = {
  article: id => `${COMMUNITY_API_BASE}/question/info?id=${encodeURIComponent(id)}`,
  video: id => `${COMMUNITY_API_BASE}/video/info?id=${encodeURIComponent(id)}`,
  project: id => `${COMMUNITY_API_BASE}/project/info?id=${encodeURIComponent(id)}`,
}

export const FEED_LINKS = {
  article: id => `/community/article/${id}.html`,
  video: id => `/community/video/${id}.html`,
  project: id => `/community/project/${id}.html`,
}

// 社区资源统一托管在 /community 下：接口里既有 /community/uploads/...（新），也有 /uploads/...（旧站遗留）
export function absolutizeCommunityUrl(value) {
  if (typeof value !== 'string' || !value) return ''
  if (value.startsWith('/community/')) return `${COMMUNITY_ORIGIN}${value}`
  if (value.startsWith('/')) return `${COMMUNITY_ORIGIN}/community${value}`
  return value
}

function listOf(payload) {
  return payload && Array.isArray(payload.list) ? payload.list : []
}

function formatDate(unixSeconds) {
  if (!unixSeconds) return ''
  const date = new Date(unixSeconds * 1000)
  if (Number.isNaN(date.getTime())) return ''
  const pad = value => String(value).padStart(2, '0')
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

function pickRepoUrl(repoUrl) {
  if (!repoUrl || typeof repoUrl !== 'object') return ''
  return repoUrl.github || repoUrl.gitee || Object.values(repoUrl).find(url => typeof url === 'string') || ''
}

// 社区接口的 description 字段是转义后的 HTML 片段，且存在混合双重转义、被截断的残损标签，
// 这里迭代解码到稳定后去标签，并清掉收尾未闭合的 "<..." 片段与残余尖括号
function toPlainText(value, { preserveBreaks = false } = {}) {
  if (typeof value !== 'string' || !value) return ''
  let decoded = value
  for (let pass = 0; pass < 4; pass += 1) {
    const next = decoded
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;|&apos;/g, '\'')
      .replace(/&nbsp;/g, ' ')
    if (next === decoded) break
    decoded = next
  }
  decoded = decoded.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  const text = decoded
    .replace(/<[^>]*>/g, ' ')
    .replace(/<[^>]*$/g, ' ')
    .replace(/[<>]/g, ' ')
  if (preserveBreaks) {
    return text
      .replace(/[ \t]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }
  return text.replace(/\s+/g, ' ').trim()
}

function stripHtml(value) {
  const text = toPlainText(value)
  return text.length > 140 ? `${text.slice(0, 140)}…` : text
}

// 详情 HTML 中的资源是站根相对路径（/community/uploads/...），文档站部署在任何域名下都要能出图，统一补全
function absolutizeHtmlUrls(html) {
  if (typeof html !== 'string' || !html) return ''
  return html.replace(/(src|href)="\//g, `$1="${COMMUNITY_ORIGIN}/`)
}

function normalizeRepos(repoUrl) {
  if (!repoUrl || typeof repoUrl !== 'object') return []
  const order = ['github', 'gitee']
  return order
    .filter(key => typeof repoUrl[key] === 'string' && repoUrl[key])
    .map(key => ({ label: key === 'github' ? 'GitHub' : 'Gitee', url: repoUrl[key] }))
}

export function normalizeFeed({ articles, videos, projects } = {}) {
  return {
    generatedAt: new Date().toISOString(),
    articles: listOf(articles).map(item => ({
      id: String(item.id ?? ''),
      title: item.title ?? '',
      link: FEED_LINKS.article(item.id),
      authorName: item.author_name ?? '',
      authorAvatar: absolutizeCommunityUrl(item.author_avatar),
      description: stripHtml(item.description),
      publishedAt: formatDate(item.created_at),
      viewCount: item.view_count ?? 0,
    })),
    videos: listOf(videos).map(item => ({
      id: String(item.id ?? ''),
      title: item.title ?? '',
      link: FEED_LINKS.video(item.id),
      cover: absolutizeCommunityUrl(item.cover),
      duration: item.duration ?? 0,
      authorName: item.author_name ?? '',
      viewCount: item.view_count ?? 0,
    })),
    projects: listOf(projects).map(item => ({
      id: String(item.id ?? ''),
      title: item.title ?? '',
      link: FEED_LINKS.project(item.id),
      cover: absolutizeCommunityUrl(item.cover),
      description: stripHtml(item.description),
      repo: pickRepoUrl(item.repo_url),
      tags: (Array.isArray(item.tags) ? item.tags : []).map(tag => tag?.display_name ?? '').filter(Boolean),
    })),
  }
}

// 详情数据：文章用后端渲染好的 html；视频用 iframe 嵌入代码；项目正文是 markdown 文本，站内按纯文本段落展示
export function normalizeDetail(type, item = {}) {
  const detail = {
    type,
    id: String(item.id ?? ''),
    title: item.title ?? '',
    description: stripHtml(item.description),
    cover: absolutizeCommunityUrl(item.cover),
    authorName: item.author_name ?? '',
    authorAvatar: absolutizeCommunityUrl(item.author_avatar),
    publishedAt: formatDate(item.create_time ?? item.created_at),
    viewCount: item.view_count ?? 0,
    tags: (Array.isArray(item.tags) ? item.tags : []).map(tag => (typeof tag === 'string' ? tag : tag?.display_name ?? '')).filter(Boolean),
  }
  if (type === 'article') {
    let html = absolutizeHtmlUrls(item.html || '')
    // 正文 markdown 常以与标题一致的一级标题开头，站内已渲染标题，去重避免重复大标题
    const leading = html.match(/^\s*<h1[^>]*>([\s\S]*?)<\/h1>/)
    if (leading && toPlainText(leading[1]) === toPlainText(item.title || ''))
      html = html.slice(html.indexOf(leading[0]) + leading[0].length)
    detail.html = html
  }
  else if (type === 'video') {
    detail.embedCode = typeof item.code === 'string' ? item.code : ''
    detail.externalLink = item.external_link ?? ''
    detail.intro = toPlainText(item.content || item.description || '', { preserveBreaks: true })
    detail.duration = item.duration ?? 0
  }
  else if (type === 'project') {
    detail.repos = normalizeRepos(item.repo_url)
    detail.body = toPlainText(item.content || '', { preserveBreaks: true })
  }
  return detail
}

async function fetchJson(fetchImpl, url, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
    const body = await response.json()
    if (!body || body.code !== 200) throw new Error(`unexpected payload for ${url}: ${JSON.stringify(body)?.slice(0, 120)}`)
    return body.data ?? {}
  }
  finally {
    clearTimeout(timer)
  }
}

export async function collectFeed({ fetchImpl = fetch, timeoutMs = 10000 } = {}) {
  const [articles, videos, projects] = await Promise.all(
    Object.values(ENDPOINTS).map(url => fetchJson(fetchImpl, url, timeoutMs)),
  )
  return normalizeFeed({ articles, videos, projects })
}

export async function collectDetails(feed, { fetchImpl = fetch, timeoutMs = 10000, concurrency = 4 } = {}) {
  const jobs = [
    ...feed.articles.map(item => ['article', item.id]),
    ...feed.videos.map(item => ['video', item.id]),
    ...feed.projects.map(item => ['project', item.id]),
  ]
  const details = {}
  let cursor = 0
  async function worker() {
    while (cursor < jobs.length) {
      const [type, id] = jobs[cursor]
      cursor += 1
      const data = await fetchJson(fetchImpl, DETAIL_ENDPOINTS[type](id), timeoutMs)
      details[`${type}/${id}`] = normalizeDetail(type, data)
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker))
  return details
}

// 每个详情条目生成一个壳 markdown，路由为 /community/<type>/<id>.html，正文由 CommunityDetail 按 frontmatter 数据渲染
export function buildDetailPages(details) {
  return Object.values(details).map(detail => ({
    path: `community/${detail.type}/${detail.id}.md`,
    markdown: [
      '---',
      'layout: portal',
      `title: ${JSON.stringify(detail.title)}`,
      ...(detail.description ? [`description: ${JSON.stringify(detail.description)}`] : []),
      '---',
      '',
      '<CommunityDetail />',
      '',
    ].join('\n'),
  }))
}

export function writeFeed(feed, path = FEED_PATH) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(feed, null, 2)}\n`)
}

export const DETAILS_PATH = fileURLToPath(new URL('../.vitepress/theme/components/community/community-details.json', import.meta.url))

export function writeDetails(details, path = DETAILS_PATH) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(details, null, 2)}\n`)
}

export function writeDetailPages(pages, outDir = fileURLToPath(new URL('../.content', import.meta.url))) {
  for (const page of pages) {
    const destination = resolve(outDir, page.path)
    if (!destination.startsWith(resolve(outDir))) throw new Error(`detail page escapes content root: ${page.path}`)
    mkdirSync(dirname(destination), { recursive: true })
    writeFileSync(destination, page.markdown)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let feed
  try {
    feed = await collectFeed()
    writeFeed(feed)
    console.log(`community feed synced: ${feed.articles.length} articles, ${feed.videos.length} videos, ${feed.projects.length} projects`)
  }
  catch (error) {
    if (existsSync(FEED_PATH)) {
      console.warn(`community feed sync failed (${error.message}); keeping existing snapshot`)
      feed = JSON.parse(readFileSync(FEED_PATH, 'utf8'))
    }
    else {
      console.warn(`community feed sync failed (${error.message}); writing empty placeholder`)
      feed = normalizeFeed({})
      writeFeed(feed)
    }
  }

  try {
    const details = await collectDetails(feed)
    writeDetails(details)
    writeDetailPages(buildDetailPages(details))
    console.log(`community details synced: ${Object.keys(details).length} detail pages`)
  }
  catch (error) {
    console.warn(`community detail sync failed (${error.message}); keeping existing detail snapshot`)
  }
}
