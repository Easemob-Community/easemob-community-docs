<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import VPDocFooter from 'vitepress/dist/client/theme-default/components/VPDocFooter.vue'
import DocsSidebar from './DocsSidebar.vue'
import DocsToc from './DocsToc.vue'
import DocsLocalNav from './DocsLocalNav.vue'
import { useDocsNavigation } from '../../composables/use-docs-navigation'

const { theme } = useData()
const route = useRoute()
const { hasSidebar, hasAside } = useDocsNavigation()
const pageName = computed(() => route.path.replace(/[./]+/g, '_').replace(/_html$/, ''))
</script>

<template>
  <div class="VPDoc docs-layout" :class="{ 'has-sidebar': hasSidebar, 'has-aside': hasAside }">
    <slot name="local-nav"><DocsLocalNav /></slot>
    <div class="docs-layout__container">
      <div v-if="hasSidebar" class="docs-layout__sidebar">
        <slot name="sidebar"><DocsSidebar /></slot>
      </div>
      <div class="docs-layout__content">
        <div class="content-container">
          <slot name="doc-before" />
          <main id="doc-content" class="main" tabindex="-1">
            <Content
              class="vp-doc"
              :class="[pageName, theme.externalLinkIcon && 'external-link-icon-enabled']"
            />
          </main>
          <VPDocFooter>
            <template #doc-footer-before><slot name="doc-footer-before" /></template>
          </VPDocFooter>
          <slot name="doc-after" />
        </div>
      </div>
      <div v-if="hasAside" class="docs-layout__toc">
        <slot name="toc"><DocsToc /></slot>
      </div>
    </div>
  </div>
</template>

<style scoped>
.docs-layout__container {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  max-width: var(--docs-layout-max-width);
  min-height: calc(100vh - var(--docs-header-total));
  margin: 0 auto;
}

.docs-layout__content,
.content-container {
  min-width: 0;
}

.docs-layout__content {
  padding: var(--doc-space-6) var(--doc-space-5) 8rem;
}

.content-container {
  max-width: 46rem;
  margin: 0 auto;
}

.docs-layout__sidebar,
.docs-layout__toc {
  display: none;
}

@media (min-width: 1024px) {
  .docs-layout__container {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .docs-layout__sidebar {
    display: block;
    width: var(--docs-sidebar-width);
  }

  .docs-layout__toc {
    display: block;
    width: var(--docs-toc-width);
  }

  .docs-layout__content {
    padding: var(--doc-space-7) var(--doc-space-6) 8rem;
  }
}
</style>
