<script setup lang="ts">
import { computed, nextTick, provide, watch } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import DocsBreadcrumb from './components/DocsBreadcrumb.vue'
import DocsHeroInfo from './components/DocsHeroInfo.vue'
import CheckUpdates from './components/CheckUpdates.vue'
import BackToTop from './components/BackToTop.vue'
import CommunityHome from './components/home/CommunityHome.vue'
import ProductHome from './components/home/ProductHome.vue'
import SiteHeader from './components/navigation/SiteHeader.vue'
import DocsLayout from './components/navigation/DocsLayout.vue'
import { getDocsSectionNav } from './docs-context'
import { useCodeGroupSync } from './composables/use-code-group-sync'

const { Layout } = DefaultTheme
const { isDark, page, frontmatter } = useData()

// 同页同 label 集合的代码组共享选择；只在客户端挂载后绑定，SSR 无副作用。
useCodeGroupSync()

const version = import.meta.env.EASEMOB_UIKIT_VERSION
const chatroomVersion = import.meta.env.EASEMOB_UIKIT_CHATROOM_VERSION
const uniappVersion = import.meta.env.EASEMOB_UIKIT_UNIAPP_VERSION
const callkitVersion = import.meta.env.EASEMOB_UIKIT_CALLKIT_VERSION
const isCommunityHome = computed(() => page.value.relativePath === 'index.md')
const isPortalPage = computed(() => frontmatter.value.layout === 'portal')
const isDocsLayout = computed(() => frontmatter.value.layout !== 'home' && !isPortalPage.value)
const hasDocsCategories = computed(() => (
  isDocsLayout.value && getDocsSectionNav(page.value.relativePath).length > 0
))
// 产品首页（Vue / uniApp / CallKit）与社区首页共用一套版式：不再走 VitePress 默认 hero + features
const productHomeKey = computed(() => {
  if (page.value.relativePath === 'uniapp/index.md') return 'uniapp'
  if (page.value.relativePath === 'callkit/index.md') return 'callkit'
  return 'vue'
})
const isProductHome = computed(() => (
  page.value.relativePath === 'vue/index.md'
  || page.value.relativePath === 'uniapp/index.md'
  || page.value.relativePath === 'callkit/index.md'
))

watch(
  isDark,
  (dark) => {
    if (typeof document === 'undefined') return
    document.documentElement.setAttribute('data-uikit-theme', dark ? 'dark' : 'light')
  },
  { immediate: true },
)

const heroVersionText = computed(() => {
  if (page.value.relativePath === 'index.md') return ''
  if (page.value.relativePath.startsWith('uniapp/')) return `v${uniappVersion}`
  if (page.value.relativePath.startsWith('callkit/'))
    return callkitVersion ? `v${callkitVersion}` : ''
  if (page.value.relativePath.startsWith('chatroom/'))
    return chatroomVersion ? `v${chatroomVersion}` : ''
  return `v${version}`
})

provide('toggle-appearance', async ({ clientX: x, clientY: y }: { clientX: number, clientY: number }) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    isDark.value = !isDark.value
    return
  }

  const clipPath = [
    `circle(0px at ${x}px ${y}px)`,
    `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`,
  ]

  await document.startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()
  }).ready

  document.documentElement.animate(
    { clipPath: isDark.value ? clipPath.reverse() : clipPath },
    {
      duration: 320,
      easing: 'ease-in',
      pseudoElement: `::view-transition-${isDark.value ? 'old' : 'new'}(root)`,
    },
  )
})
</script>

<template>
  <Content v-if="frontmatter.layout === false" />
  <div
    v-else
    class="site-shell"
    :class="[frontmatter.pageClass, { 'site-shell--with-categories': hasDocsCategories, 'site-shell--product-home': isProductHome }]"
  >
    <a v-if="isDocsLayout || isPortalPage || isProductHome" class="site-shell__skip" href="#doc-content">跳到正文</a>
    <SiteHeader />
    <div v-if="isPortalPage" class="portal-page"><Content /></div>
    <ProductHome v-else-if="isProductHome" :product="productHomeKey" />
    <DocsLayout v-else-if="isDocsLayout">
      <template #doc-before><DocsBreadcrumb /></template>
    </DocsLayout>
    <Layout v-else class="home-layout">
      <template v-if="isCommunityHome" #home-hero-before><CommunityHome /></template>
      <template #home-hero-info>
        <DocsHeroInfo
          :name="frontmatter.hero?.name"
          :text="frontmatter.hero?.text"
          :tagline="frontmatter.hero?.tagline"
          :version="heroVersionText"
        />
      </template>
    </Layout>
    <CheckUpdates />
    <BackToTop />
  </div>
</template>

<style scoped>
.site-shell {
  min-height: 100vh;
  padding-top: var(--docs-header-total);
}

.site-shell--with-categories {
  --docs-header-total: calc(var(--docs-header-height) + var(--docs-category-height));
}

.portal-page {
  min-height: calc(100vh - var(--docs-header-total));
}

.site-shell__skip {
  position: fixed;
  z-index: 100;
  top: var(--doc-space-2);
  left: var(--doc-space-2);
  padding: var(--doc-space-2) var(--doc-space-4);
  border-radius: var(--doc-radius-md);
  background: var(--vp-c-bg);
  color: var(--doc-link-text);
  transform: translateY(-200%);
}

.site-shell__skip:focus {
  transform: translateY(0);
}

.home-layout :deep(.VPNav),
.home-layout :deep(.VPLocalNav),
.home-layout :deep(.VPSidebar) {
  display: none;
}

.home-layout :deep(.VPContent) {
  padding-top: 0;
}

@media (max-width: 1023px) {
  .site-shell--with-categories {
    --docs-header-total: var(--docs-header-height);
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-shell__skip {
    transition: none;
  }
}
</style>
