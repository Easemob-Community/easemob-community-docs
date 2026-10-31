<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import AppIcon from '../AppIcon.vue'
import details from './community-details.json'

interface DetailRepo {
  label: string
  url: string
}

interface CommunityDetail {
  type: 'article' | 'video' | 'project'
  id: string
  title: string
  description: string
  cover: string
  authorName: string
  authorAvatar: string
  publishedAt: string
  viewCount: number
  tags: string[]
  html?: string
  embedCode?: string
  externalLink?: string
  intro?: string
  duration?: number
  repos?: DetailRepo[]
  body?: string
}

const TYPE_LABELS: Record<string, string> = {
  article: '文章',
  video: '视频教程',
  project: '开源项目',
}

const { page } = useData()

const detail = computed(() => {
  const key = page.value.relativePath.replace(/\.md$/, '').replace(/^community\//, '')
  return (details as Record<string, CommunityDetail>)[key]
})

const sourceLink = computed(() => {
  if (!detail.value) return ''
  return `https://www.easemob.com/community/${detail.value.type}/${detail.value.id}`
})

const paragraphs = computed(() => {
  const text = detail.value?.type === 'project' ? detail.value.body : detail.value?.intro
  if (!text) return []
  return text.split(/\n{2,}/).map(chunk => chunk.trim()).filter(Boolean)
})

function formatDuration(totalSeconds = 0): string {
  if (!totalSeconds || totalSeconds < 0) return ''
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

function formatViews(count = 0): string {
  if (!count) return ''
  return count >= 10000 ? `${(count / 10000).toFixed(1)} 万浏览` : `${count} 次浏览`
}
</script>

<template>
  <main v-if="detail" id="doc-content" class="community-detail">
    <div class="community-detail__container">
      <a class="community-detail__back" href="/community.html">
        <AppIcon name="arrow-right" class="community-detail__back-icon" /><span>返回社区精选</span>
      </a>

      <header class="community-detail__head">
        <p class="community-detail__eyebrow">{{ TYPE_LABELS[detail.type] }}</p>
        <h1>{{ detail.title }}</h1>
        <div class="community-detail__meta">
          <img v-if="detail.authorAvatar" class="community-detail__avatar" :src="detail.authorAvatar" alt="" width="28" height="28">
          <span v-if="detail.authorName">{{ detail.authorName }}</span>
          <span v-if="detail.publishedAt">{{ detail.publishedAt }}</span>
          <span v-if="formatDuration(detail.duration)">时长 {{ formatDuration(detail.duration) }}</span>
          <span v-if="formatViews(detail.viewCount)">{{ formatViews(detail.viewCount) }}</span>
          <a
            class="community-detail__source"
            :href="sourceLink"
            target="_blank"
            rel="noopener noreferrer"
          >在社区查看<AppIcon name="arrow-up-right" /></a>
        </div>
        <p v-if="detail.description && detail.type !== 'project'" class="community-detail__lede">{{ detail.description }}</p>
      </header>

      <div v-if="detail.type === 'article'" class="community-detail__html" v-html="detail.html" />

      <template v-else-if="detail.type === 'video'">
        <div v-if="detail.embedCode" class="community-detail__embed" v-html="detail.embedCode" />
        <div v-else-if="detail.externalLink" class="community-detail__watch">
          <a class="community-detail__watch-button" :href="detail.externalLink" target="_blank" rel="noopener noreferrer">
            <AppIcon name="play" /><span>前往观看</span>
          </a>
        </div>
        <p v-for="(chunk, index) in paragraphs" :key="index" class="community-detail__text">{{ chunk }}</p>
      </template>

      <template v-else>
        <img v-if="detail.cover" class="community-detail__cover" :src="detail.cover" alt="" width="960" height="540">
        <div v-if="detail.repos?.length" class="community-detail__repos">
          <a
            v-for="repo in detail.repos"
            :key="repo.url"
            class="community-detail__repo"
            :href="repo.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            <AppIcon name="github" /><span>{{ repo.label }} 仓库</span><AppIcon name="arrow-up-right" />
          </a>
        </div>
        <p v-if="detail.description" class="community-detail__text community-detail__text--lead">{{ detail.description }}</p>
        <p v-for="(chunk, index) in paragraphs" :key="index" class="community-detail__text">{{ chunk }}</p>
        <div v-if="detail.tags.length" class="community-detail__tags">
          <span v-for="tag in detail.tags" :key="tag" class="community-detail__tag">{{ tag }}</span>
        </div>
      </template>
    </div>
  </main>
  <main v-else id="doc-content" class="community-detail community-detail--missing">
    <div class="community-detail__container">
      <p>内容不存在或已下架。</p>
      <a class="community-detail__back" href="/community.html"><span>返回社区精选</span></a>
    </div>
  </main>
</template>

<style scoped>
.community-detail {
  padding-block: var(--doc-space-6) var(--home-section-space);
}

.community-detail__container {
  max-width: var(--home-content-width);
  margin-inline: auto;
  padding-inline: var(--doc-space-5);
}

.community-detail__back {
  display: inline-flex;
  gap: var(--doc-space-1);
  align-items: center;
  min-height: 44px;
  padding-inline: var(--doc-space-3);
  margin-bottom: var(--doc-space-4);
  border-radius: var(--doc-radius-md);
  color: var(--doc-link-text);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}

.community-detail__back:hover {
  background: var(--doc-nav-hover-bg);
}

.community-detail__back-icon {
  transform: rotate(180deg);
}

.community-detail__head {
  padding-bottom: var(--doc-space-5);
  border-bottom: 1px solid var(--home-border);
}

.community-detail__eyebrow {
  margin: 0 0 var(--doc-space-2);
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.community-detail h1 {
  margin: 0;
  font-family: var(--vp-font-family-display);
  font-size: clamp(1.6rem, 3.4vw, 2.2rem);
  color: var(--vp-c-text-1);
  letter-spacing: 0.01em;
  line-height: 1.3;
}

.community-detail__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-3);
  align-items: center;
  margin-top: var(--doc-space-4);
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
}

.community-detail__avatar {
  width: 28px;
  height: 28px;
  border-radius: var(--doc-radius-pill);
  object-fit: cover;
}

.community-detail__source {
  display: inline-flex;
  gap: 2px;
  align-items: center;
  min-height: 44px;
  margin-left: auto;
  color: var(--doc-link-text);
  font-size: 0.8125rem;
  text-decoration: none;
}

.community-detail__source:hover {
  text-decoration: underline;
}

.community-detail__lede {
  margin: var(--doc-space-4) 0 0;
  color: var(--vp-c-text-2);
  font-size: 1rem;
  line-height: 1.75;
}

.community-detail__html {
  padding-top: var(--doc-space-5);
  max-width: 860px;
  color: var(--vp-c-text-1);
  font-size: 1rem;
  line-height: 1.8;
}

.community-detail__embed {
  margin-top: var(--doc-space-5);
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--home-border);
  border-radius: var(--doc-radius-lg);
  background: #000;
}

.community-detail__embed :deep(iframe) {
  width: 100%;
  height: 100%;
  display: block;
}

.community-detail__watch {
  margin-top: var(--doc-space-5);
}

.community-detail__watch-button {
  display: inline-flex;
  gap: var(--doc-space-2);
  align-items: center;
  min-height: 44px;
  padding-inline: var(--doc-space-5);
  border-radius: var(--doc-radius-pill);
  background: var(--home-button-primary-bg);
  color: var(--home-button-primary-text);
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.community-detail__watch-button:hover {
  background: var(--home-button-primary-hover);
}

.community-detail__cover {
  margin-top: var(--doc-space-5);
  width: min(480px, 100%);
  border: 1px solid var(--home-border);
  border-radius: var(--doc-radius-lg);
  background: var(--vp-c-bg-soft);
}

.community-detail__repos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-3);
  margin-top: var(--doc-space-5);
}

.community-detail__repo {
  display: inline-flex;
  gap: var(--doc-space-2);
  align-items: center;
  min-height: 44px;
  padding-inline: var(--doc-space-4);
  border: 1px solid var(--home-border);
  border-radius: var(--doc-radius-pill);
  background: var(--home-card-bg);
  color: var(--doc-link-text);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
}

.community-detail__repo:hover {
  background: var(--home-card-hover);
}

.community-detail__text {
  max-width: 860px;
  margin: var(--doc-space-4) 0 0;
  color: var(--vp-c-text-1);
  font-size: 1rem;
  line-height: 1.8;
  white-space: pre-wrap;
}

.community-detail__text--lead {
  color: var(--vp-c-text-2);
  font-size: 1.0625rem;
}

.community-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-1);
  margin-top: var(--doc-space-5);
}

.community-detail__tag {
  padding: 2px var(--doc-space-2);
  border-radius: var(--doc-radius-pill);
  background: var(--vp-c-brand-soft);
  color: var(--doc-link-text);
  font-size: 0.75rem;
  line-height: 1.6;
}

/* 文章正文来自社区后端渲染的 HTML，这里只补排版与主题适配，不改变内容 */
.community-detail__html :deep(h1),
.community-detail__html :deep(h2),
.community-detail__html :deep(h3),
.community-detail__html :deep(h4) {
  font-family: var(--vp-font-family-display);
  color: var(--vp-c-text-1);
  line-height: 1.4;
}

.community-detail__html :deep(h2) {
  margin-top: 2em;
  padding-top: 1em;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 1.35rem;
}

.community-detail__html :deep(h3) {
  margin-top: 1.6em;
  font-size: 1.15rem;
}

.community-detail__html :deep(p),
.community-detail__html :deep(li) {
  color: var(--vp-c-text-2);
  line-height: 1.8;
}

.community-detail__html :deep(ul),
.community-detail__html :deep(ol) {
  padding-left: 1.4em;
}

.community-detail__html :deep(a) {
  color: var(--doc-link-text);
}

.community-detail__html :deep(img) {
  max-width: 100%;
  border-radius: var(--doc-radius-lg);
}

.community-detail__html :deep(blockquote) {
  margin: 1em 0;
  padding: 0.5em 1em;
  border-left: 3px solid var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-radius: 0 var(--doc-radius-md) var(--doc-radius-md) 0;
}

.community-detail__html :deep(code) {
  padding: 0.15em 0.4em;
  border-radius: var(--doc-radius-sm);
  background: var(--vp-c-bg-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 0.875em;
}

.community-detail__html :deep(pre) {
  overflow-x: auto;
  padding: var(--doc-space-4);
  border-radius: var(--doc-radius-lg);
  background: var(--vp-c-bg-soft);
}

.community-detail__html :deep(pre code) {
  padding: 0;
  background: transparent;
}

.community-detail__back:focus-visible,
.community-detail__source:focus-visible,
.community-detail__repo:focus-visible,
.community-detail__watch-button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.community-detail--missing {
  min-height: 50vh;
  color: var(--vp-c-text-2);
}

@media (max-width: 640px) {
  .community-detail__container {
    padding-inline: var(--doc-space-4);
  }

  .community-detail__source {
    margin-left: 0;
    width: 100%;
  }
}
</style>
