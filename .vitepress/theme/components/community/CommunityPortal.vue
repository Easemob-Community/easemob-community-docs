<script setup lang="ts">
import { reactive } from 'vue'
import AppIcon from '../AppIcon.vue'
import feed from './community-feed.json'

const COMMUNITY_HOME = 'https://www.easemob.com/community/'
const VIDEO_LIST = 'https://www.easemob.com/community/videos'
const PROJECT_LIST = 'https://www.easemob.com/community/projects'

interface FeedArticle {
  id: string
  title: string
  link: string
  authorName: string
  authorAvatar: string
  description: string
  publishedAt: string
  viewCount: number
}

interface FeedVideo {
  id: string
  title: string
  link: string
  cover: string
  duration: number
  authorName: string
  viewCount: number
}

interface FeedProject {
  id: string
  title: string
  link: string
  cover: string
  description: string
  repo: string
  tags: string[]
}

const articles = (feed.articles ?? []) as FeedArticle[]
const videos = (feed.videos ?? []) as FeedVideo[]
const projects = (feed.projects ?? []) as FeedProject[]

// 旧站遗留封面可能已失效：加载失败时回退到占位图标，避免破图
const coverErrors = reactive<Record<string, boolean>>({})

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds < 0) return ''
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

function formatViews(count: number): string {
  if (!count) return ''
  return count >= 10000 ? `${(count / 10000).toFixed(1)} 万浏览` : `${count} 次浏览`
}
</script>

<template>
  <main id="doc-content" class="community-portal">
    <section class="community-portal__hero" aria-labelledby="community-portal-title">
      <div class="community-portal__container">
        <p class="community-portal__eyebrow">Easemob Community</p>
        <h1 id="community-portal-title">开发者社区精选</h1>
        <p class="community-portal__lede">
          从环信开发者社区的热门文章、视频教程与开源项目中，找到已经被验证过的接入路径与实现经验。
        </p>
        <div class="community-portal__hero-actions">
          <a class="community-portal__button community-portal__button--primary" :href="COMMUNITY_HOME" target="_blank" rel="noopener noreferrer">
            <span>进入开发者社区</span><AppIcon name="arrow-up-right" />
          </a>
          <a class="community-portal__button community-portal__button--secondary" :href="PROJECT_LIST" target="_blank" rel="noopener noreferrer">
            <AppIcon name="github" /><span>浏览开源项目</span>
          </a>
        </div>
      </div>
    </section>

    <section class="community-portal__section" aria-labelledby="community-portal-articles">
      <div class="community-portal__container">
        <header class="community-portal__section-head">
          <div>
            <p class="community-portal__eyebrow">Hot articles</p>
            <h2 id="community-portal-articles">热门文章</h2>
          </div>
          <a class="community-portal__more" :href="COMMUNITY_HOME" target="_blank" rel="noopener noreferrer">
            <span>前往社区</span><AppIcon name="arrow-right" />
          </a>
        </header>
        <ol class="community-portal__article-list">
          <li v-for="(article, index) in articles" :key="article.id" class="community-portal__article">
            <a class="community-portal__article-link" :href="article.link">
              <span class="community-portal__article-rank" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="community-portal__article-main">
                <span class="community-portal__article-title">{{ article.title }}</span>
                <span v-if="article.description" class="community-portal__article-desc">{{ article.description }}</span>
                <span class="community-portal__article-meta">
                  <img v-if="article.authorAvatar" class="community-portal__article-avatar" :src="article.authorAvatar" alt="" width="20" height="20" loading="lazy">
                  <span v-if="article.authorName">{{ article.authorName }}</span>
                  <span v-if="article.publishedAt">{{ article.publishedAt }}</span>
                  <span v-if="formatViews(article.viewCount)">{{ formatViews(article.viewCount) }}</span>
                </span>
              </span>
              <AppIcon class="community-portal__article-arrow" name="arrow-right" />
            </a>
          </li>
        </ol>
      </div>
    </section>

    <section class="community-portal__section" aria-labelledby="community-portal-videos">
      <div class="community-portal__container">
        <header class="community-portal__section-head">
          <div>
            <p class="community-portal__eyebrow">Video tutorials</p>
            <h2 id="community-portal-videos">视频教程</h2>
          </div>
          <a class="community-portal__more" :href="VIDEO_LIST" target="_blank" rel="noopener noreferrer">
            <span>全部视频</span><AppIcon name="arrow-right" />
          </a>
        </header>
        <div class="community-portal__card-grid community-portal__card-grid--videos">
          <a
            v-for="video in videos"
            :key="video.id"
            class="community-portal__card"
            :href="video.link"
          >
            <span class="community-portal__card-cover">
              <img v-if="video.cover && !coverErrors[`video-${video.id}`]" :src="video.cover" alt="" width="480" height="270" loading="lazy" @error="coverErrors[`video-${video.id}`] = true">
              <span v-if="!video.cover || coverErrors[`video-${video.id}`]" class="community-portal__card-cover-fallback" aria-hidden="true"><AppIcon name="play" /></span>
              <span v-if="formatDuration(video.duration)" class="community-portal__duration">{{ formatDuration(video.duration) }}</span>
            </span>
            <span class="community-portal__card-body">
              <span class="community-portal__card-title">{{ video.title }}</span>
              <span class="community-portal__card-meta">
                <span v-if="video.authorName">{{ video.authorName }}</span>
                <span v-if="formatViews(video.viewCount)">{{ formatViews(video.viewCount) }}</span>
              </span>
            </span>
          </a>
        </div>
      </div>
    </section>

    <section class="community-portal__section" aria-labelledby="community-portal-projects">
      <div class="community-portal__container">
        <header class="community-portal__section-head">
          <div>
            <p class="community-portal__eyebrow">Open source</p>
            <h2 id="community-portal-projects">开源项目</h2>
          </div>
          <a class="community-portal__more" :href="PROJECT_LIST" target="_blank" rel="noopener noreferrer">
            <span>全部项目</span><AppIcon name="arrow-right" />
          </a>
        </header>
        <div class="community-portal__card-grid">
          <a
            v-for="project in projects"
            :key="project.id"
            class="community-portal__card community-portal__card--project"
            :href="project.link"
          >
            <span class="community-portal__card-cover community-portal__card-cover--project">
              <img v-if="project.cover && !coverErrors[`project-${project.id}`]" :src="project.cover" alt="" width="480" height="270" loading="lazy" @error="coverErrors[`project-${project.id}`] = true">
              <span v-if="!project.cover || coverErrors[`project-${project.id}`]" class="community-portal__card-cover-fallback" aria-hidden="true"><AppIcon name="github" /></span>
            </span>
            <span class="community-portal__card-body">
              <span class="community-portal__card-title">{{ project.title }}</span>
              <span v-if="project.description" class="community-portal__card-desc">{{ project.description }}</span>
              <span v-if="project.tags.length" class="community-portal__tags">
                <span v-for="tag in project.tags" :key="tag" class="community-portal__tag">{{ tag }}</span>
              </span>
            </span>
          </a>
        </div>
        <p class="community-portal__repo-note">
          更多插件、扩展示例与完整项目，也托管在
          <a href="https://github.com/Easemob-Community" target="_blank" rel="noopener noreferrer">Easemob-Community</a>
          开放仓库中。
        </p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.community-portal {
  --portal-max-width: var(--home-content-width);
  padding-bottom: var(--home-section-space);
}

.community-portal__container {
  max-width: var(--portal-max-width);
  margin-inline: auto;
  padding-inline: var(--doc-space-5);
}

.community-portal__hero {
  padding-block: clamp(3rem, 7vw, 5.5rem) var(--doc-space-7);
  border-bottom: 1px solid var(--home-border);
  background:
    radial-gradient(60% 120% at 15% 0%, var(--home-glow), transparent 70%),
    linear-gradient(var(--home-grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--home-grid-line) 1px, transparent 1px);
  background-size: auto, 44px 44px, 44px 44px;
}

.community-portal__eyebrow {
  margin: 0 0 var(--doc-space-2);
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.community-portal h1,
.community-portal h2 {
  margin: 0;
  font-family: var(--vp-font-family-display);
  color: var(--vp-c-text-1);
  letter-spacing: 0.01em;
}

.community-portal h1 {
  font-size: clamp(1.9rem, 4vw, 2.6rem);
}

.community-portal h2 {
  font-size: clamp(1.3rem, 2.6vw, 1.7rem);
}

.community-portal__lede {
  max-width: 560px;
  margin: var(--doc-space-3) 0 0;
  color: var(--vp-c-text-2);
  font-size: 1rem;
  line-height: 1.75;
}

.community-portal__hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-3);
  margin-top: var(--doc-space-5);
}

.community-portal__button {
  display: inline-flex;
  gap: var(--doc-space-2);
  align-items: center;
  min-height: 44px;
  padding: 0 var(--doc-space-5);
  border-radius: var(--doc-radius-pill);
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
  transition:
    color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.community-portal__button--primary {
  background: var(--home-button-primary-bg);
  color: var(--home-button-primary-text);
}

.community-portal__button--primary:hover {
  background: var(--home-button-primary-hover);
}

.community-portal__button--secondary {
  border: 1px solid var(--home-border);
  background: var(--home-card-bg);
  color: var(--doc-link-text);
}

.community-portal__button--secondary:hover {
  background: var(--home-card-hover);
}

.community-portal__section {
  padding-top: var(--home-section-space);
}

.community-portal__section + .community-portal__section {
  padding-top: calc(var(--home-section-space) * 0.8);
}

.community-portal__section-head {
  display: flex;
  gap: var(--doc-space-4);
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--doc-space-5);
}

.community-portal__more {
  display: inline-flex;
  gap: var(--doc-space-1);
  align-items: center;
  min-height: 44px;
  padding-inline: var(--doc-space-3);
  border-radius: var(--doc-radius-md);
  color: var(--doc-link-text);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.community-portal__more:hover {
  background: var(--doc-nav-hover-bg);
}

.community-portal__article-list {
  display: grid;
  gap: var(--doc-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: portal-articles;
}

.community-portal__article-link {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--doc-space-4);
  align-items: start;
  padding: var(--doc-space-4);
  border: 1px solid var(--home-border);
  border-radius: var(--doc-radius-lg);
  background: var(--home-card-bg);
  text-decoration: none;
  transition:
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    border-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.community-portal__article-link:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--home-card-hover);
}

.community-portal__article-rank {
  font-family: var(--vp-font-family-display);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  line-height: 1.4;
}

.community-portal__article-main {
  display: grid;
  gap: var(--doc-space-1);
  min-width: 0;
}

.community-portal__article-title {
  color: var(--vp-c-text-1);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.5;
}

.community-portal__article-desc {
  display: -webkit-box;
  overflow: hidden;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.community-portal__article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-2);
  align-items: center;
  margin-top: var(--doc-space-1);
  color: var(--vp-c-text-3, var(--vp-c-text-2));
  font-size: 0.8125rem;
}

.community-portal__article-avatar {
  width: 20px;
  height: 20px;
  border-radius: var(--doc-radius-pill);
  object-fit: cover;
}

.community-portal__article-arrow {
  margin-top: var(--doc-space-1);
  color: var(--vp-c-text-3, var(--vp-c-text-2));
}

.community-portal__card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--doc-space-4);
}

.community-portal__card-grid--videos {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.community-portal__card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--home-border);
  border-radius: var(--doc-radius-lg);
  background: var(--home-card-bg);
  text-decoration: none;
  transition:
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    border-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.community-portal__card:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--home-card-hover);
}

.community-portal__card-cover {
  position: relative;
  display: block;
  aspect-ratio: 16 / 9;
  background: var(--vp-c-bg-soft);
}

.community-portal__card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.community-portal__card-cover--project img {
  object-fit: contain;
  padding: var(--doc-space-4);
  box-sizing: border-box;
}

.community-portal__card-cover-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--vp-c-text-3, var(--vp-c-text-2));
  font-size: 1.5rem;
}

.community-portal__duration {
  position: absolute;
  right: var(--doc-space-2);
  bottom: var(--doc-space-2);
  padding: 2px var(--doc-space-2);
  border-radius: var(--doc-radius-sm);
  background: rgb(0 0 0 / 0.72);
  color: #fff;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.community-portal__card-body {
  display: grid;
  gap: var(--doc-space-2);
  padding: var(--doc-space-4);
}

.community-portal__card-title {
  color: var(--vp-c-text-1);
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.5;
}

.community-portal__card-desc {
  display: -webkit-box;
  overflow: hidden;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.community-portal__card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-2);
  color: var(--vp-c-text-3, var(--vp-c-text-2));
  font-size: 0.8125rem;
}

.community-portal__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doc-space-1);
}

.community-portal__tag {
  padding: 2px var(--doc-space-2);
  border-radius: var(--doc-radius-pill);
  background: var(--vp-c-brand-soft);
  color: var(--doc-link-text);
  font-size: 0.75rem;
  line-height: 1.6;
}

.community-portal__repo-note {
  margin: var(--doc-space-5) 0 0;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
}

.community-portal__repo-note a {
  color: var(--doc-link-text);
}

.community-portal__button:focus-visible,
.community-portal__more:focus-visible,
.community-portal__article-link:focus-visible,
.community-portal__card:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

@media (max-width: 1120px) {
  .community-portal__card-grid,
  .community-portal__card-grid--videos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .community-portal__container {
    padding-inline: var(--doc-space-4);
  }

  .community-portal__card-grid,
  .community-portal__card-grid--videos {
    grid-template-columns: minmax(0, 1fr);
  }

  .community-portal__section-head {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--doc-space-2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .community-portal__button,
  .community-portal__article-link,
  .community-portal__card {
    transition: none;
  }
}
</style>
