<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { onContentUpdated, useData, useRoute } from 'vitepress'
import { getHeaders } from 'vitepress/dist/client/theme-default/composables/outline.js'
import { useMediaQuery } from '@vueuse/core'
import DocsDrawer from './DocsDrawer.vue'
import DocsSidebar from './DocsSidebar.vue'
import DocsToc from './DocsToc.vue'
import { useDocsNavigation } from '../../composables/use-docs-navigation'

const route = useRoute()
const { frontmatter, theme } = useData()
const { currentSection, hasSidebar, hasAside } = useDocsNavigation()
const menuOpen = ref(false)
const tocOpen = ref(false)
const hasToc = ref(false)
const pendingTocFocus = ref<string>()
const isMobileViewport = useMediaQuery('(max-width: 1023px)')

function refreshToc() {
  hasToc.value = hasAside.value && getHeaders(frontmatter.value.outline ?? theme.value.outline).length > 0
}

function openMenu() {
  tocOpen.value = false
  menuOpen.value = true
}

function openToc() {
  menuOpen.value = false
  tocOpen.value = true
}

function closeMenu() {
  menuOpen.value = false
}

function closeToc(link?: string) {
  pendingTocFocus.value = link
  tocOpen.value = false
}

async function onTocClosed() {
  if (!pendingTocFocus.value) return
  const id = decodeURIComponent(pendingTocFocus.value.slice(1))
  pendingTocFocus.value = undefined
  await nextTick()
  document.getElementById(id)?.focus({ preventScroll: true })
}

watch(() => route.path, () => {
  closeMenu()
  closeToc()
})

watch(isMobileViewport, mobile => {
  if (!mobile) {
    closeMenu()
    closeToc()
  }
})

onMounted(refreshToc)
onContentUpdated(refreshToc)
</script>

<template>
  <div class="docs-local-nav">
    <button
      v-if="hasSidebar"
      type="button"
      class="docs-local-nav__button"
      aria-label="打开文档导航"
      aria-controls="docs-menu-drawer"
      :aria-expanded="menuOpen"
      @click="openMenu"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h16" /></svg>
      <span>Menu</span>
    </button>
    <span v-else />
    <button
      v-if="hasToc"
      type="button"
      class="docs-local-nav__button docs-local-nav__button--toc"
      aria-label="打开本页目录"
      aria-controls="docs-toc-drawer"
      :aria-expanded="tocOpen"
      @click="openToc"
    >
      <span>本页目录</span>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg>
    </button>
  </div>
  <DocsDrawer v-model:open="menuOpen" side="left" :title="currentSection?.label || '文档导航'">
    <DocsSidebar mobile @navigate="closeMenu" />
  </DocsDrawer>
  <DocsDrawer v-model:open="tocOpen" side="right" title="本页目录" @closed="onTocClosed">
    <DocsToc drawer @navigate="closeToc" />
  </DocsDrawer>
</template>
