<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { inBrowser, useData, useRoute } from 'vitepress'
import { VPNavBarSearch } from 'vitepress/theme'
import { useMediaQuery, useScrollLock } from '@vueuse/core'
import UiKitDocsSwitcher from '../UiKitDocsSwitcher.vue'
import DocsRepoLinks from '../DocsRepoLinks.vue'
import DocsSectionNav from '../DocsSectionNav.vue'
import SiteHeaderNav from './SiteHeaderNav.vue'
import SiteHeaderToggle from './SiteHeaderToggle.vue'
import SiteColorModeButton from './SiteColorModeButton.vue'
import AppTooltip from './AppTooltip.vue'
import { useDocsNavigation } from '../../composables/use-docs-navigation'

const route = useRoute()
const { isDark, page, site, theme } = useData()
const { globalNav, categories } = useDocsNavigation()
const open = ref(false)
const toggleButton = ref<InstanceType<typeof SiteHeaderToggle>>()
const isLocked = useScrollLock(inBrowser ? document.body : null)
const isMobileViewport = useMediaQuery('(max-width: 1023px)')
const logo = computed(() => {
  const source = theme.value.logo
  if (!source) return ''
  if (typeof source === 'string') return source
  return (isDark.value ? source.dark : source.light) || source.light || source.dark || ''
})

watch(open, value => {
  isLocked.value = value
})

watch(() => route.path, () => {
  open.value = false
})

watch(isMobileViewport, mobile => {
  if (!mobile) closeMenu()
})

function toggleMenu() {
  open.value = !open.value
}

function closeMenu() {
  open.value = false
}

function closeAndFocus() {
  if (!open.value) return
  closeMenu()
  toggleButton.value?.$el?.focus()
}

function onBodyClick(event: MouseEvent) {
  if ((event.target as HTMLElement).closest('a')) closeMenu()
}
</script>

<template>
  <header class="site-header" :class="{ 'is-open': open }" @keydown.esc="closeAndFocus">
    <div class="site-header__main">
      <div class="site-header__container">
        <div class="site-header__left">
          <a class="site-header__brand" href="/" :aria-label="`${site.title}首页`">
            <img v-if="logo" :src="logo" alt="">
            <span class="site-header__title">{{ site.title }}</span>
          </a>
        </div>
        <div class="site-header__center">
          <SiteHeaderNav :items="globalNav" variant="desktop" @navigate="closeMenu">
            <template #after-leading><UiKitDocsSwitcher /></template>
          </SiteHeaderNav>
        </div>
        <div class="site-header__right">
          <AppTooltip text="搜索文档" :kbds="['meta', 'K']">
            <VPNavBarSearch />
          </AppTooltip>
          <SiteColorModeButton />
          <DocsRepoLinks variant="header" />
          <SiteHeaderToggle ref="toggleButton" class="site-header__menu-toggle" :open="open" @click="toggleMenu" />
        </div>
      </div>
    </div>
    <DocsSectionNav v-if="categories.length" variant="desktop" />
    <Transition name="site-header-body">
      <div v-if="open" class="site-header__body" @click="onBodyClick">
        <SiteHeaderNav :items="globalNav" variant="mobile" @navigate="closeMenu">
          <template #after-leading><UiKitDocsSwitcher /></template>
        </SiteHeaderNav>
        <DocsSectionNav v-if="categories.length" variant="mobile" />
        <DocsRepoLinks variant="header" />
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.site-header {
  position: fixed;
  z-index: 40;
  inset: 0 0 auto;
  color: var(--vp-c-text-1);
  background: color-mix(in srgb, var(--vp-c-bg) 82%, transparent);
  backdrop-filter: blur(16px);
}

.site-header__main {
  height: var(--docs-header-height);
  border-bottom: 1px solid var(--vp-c-divider);
}

.site-header__container {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--doc-space-4);
  align-items: center;
  max-width: var(--docs-layout-max-width);
  height: 100%;
  margin: 0 auto;
  padding-inline: var(--doc-space-6);
}

.site-header__left,
.site-header__right {
  display: flex;
  align-items: center;
  min-width: 0;
}

.site-header__left {
  gap: var(--doc-space-2);
}

.site-header__center {
  display: flex;
  justify-content: center;
  min-width: 0;
}

.site-header__right {
  gap: var(--doc-space-1);
  justify-content: flex-end;
}

.site-header__brand {
  display: inline-flex;
  gap: var(--doc-space-3);
  align-items: center;
  min-width: 0;
  color: var(--vp-c-text-1);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.site-header__brand img {
  flex: none;
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.site-header__brand:focus-visible {
  border-radius: var(--doc-radius-sm);
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.site-header__menu-toggle {
  display: none;
}

.site-header__body {
  display: none;
}

.site-header-body-enter-active,
.site-header-body-leave-active {
  transition: opacity var(--doc-motion-base), transform var(--doc-motion-base);
}

.site-header-body-enter-from,
.site-header-body-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 1279px) {
  .site-header__title {
    display: none;
  }
}

@media (max-width: 1023px) {
  .site-header__center {
    display: none;
  }

  .site-header__container {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .site-header__menu-toggle {
    display: inline-flex;
  }

  .site-header__body {
    position: fixed;
    inset: var(--docs-header-height) 0 0;
    display: block;
    padding: var(--doc-space-4) var(--doc-space-5) var(--doc-space-6);
    border-bottom: 1px solid var(--vp-c-divider);
    background: var(--vp-c-bg);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
}

@media (max-width: 639px) {
  .site-header__container {
    gap: var(--doc-space-2);
    padding-inline: var(--doc-space-4);
  }

  .site-header__right {
    gap: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-header-body-enter-active,
  .site-header-body-leave-active {
    transition: none;
  }
}
</style>
