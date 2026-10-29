<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import AppIcon from './AppIcon.vue'
import { getDocsSection, getDocsSectionNav } from '../docs-context'

withDefaults(defineProps<{
  variant?: 'desktop' | 'mobile'
}>(), {
  variant: 'desktop',
})

const { page } = useData()
const sections = computed(() => getDocsSectionNav(page.value.relativePath))
const currentSection = computed(() => getDocsSection(page.value.relativePath))
</script>

<template>
  <nav
    v-if="sections.length"
    class="docs-section-nav"
    :class="`docs-section-nav--${variant}`"
    aria-label="文档分类"
  >
    <ul class="docs-section-nav__list">
      <li v-for="item in sections" :key="item.label">
        <a
          class="docs-section-nav__link"
          :class="{ 'is-active': currentSection?.label === item.label }"
          :href="item.link"
          :aria-current="currentSection?.label === item.label ? 'page' : undefined"
        >
          <AppIcon :name="item.icon" />
          <span>{{ item.label }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.docs-section-nav {
  min-inline-size: 0;
}

.docs-section-nav__list {
  display: flex;
  gap: var(--doc-space-2);
  align-items: stretch;
  max-inline-size: var(--docs-layout-max-width);
  min-block-size: var(--docs-category-height);
  margin: 0 auto;
  padding: 0 var(--doc-space-6);
  list-style: none;
  overflow-x: auto;
  scrollbar-width: none;
}

.docs-section-nav__list::-webkit-scrollbar {
  display: none;
}

.docs-section-nav__link {
  position: relative;
  display: inline-flex;
  gap: var(--doc-space-2);
  align-items: center;
  min-block-size: var(--docs-category-height);
  padding-inline: var(--doc-space-3);
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.docs-section-nav__link::after {
  position: absolute;
  inset-inline: var(--doc-space-3);
  inset-block-end: 0;
  block-size: 2px;
  border-radius: var(--doc-radius-pill);
  background: var(--vp-c-brand-1);
  content: '';
  opacity: 0;
  transform: scaleX(0.5);
  transition: opacity var(--doc-motion-fast), transform var(--doc-motion-fast);
}

.docs-section-nav__link:hover,
.docs-section-nav__link.is-active {
  color: var(--doc-nav-active-text);
}

.docs-section-nav__link.is-active {
  font-weight: 600;
}

.docs-section-nav__link.is-active::after {
  opacity: 1;
  transform: scaleX(1);
}

.docs-section-nav__link:focus-visible {
  border-radius: var(--doc-radius-sm);
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}

.docs-section-nav--desktop {
  display: none;
}

.docs-section-nav--mobile {
  margin-top: var(--doc-space-4);
  padding-top: var(--doc-space-4);
  border-block-start: 1px solid var(--vp-c-divider);
}

.docs-section-nav--mobile .docs-section-nav__list {
  display: grid;
  gap: var(--doc-space-1);
  padding: 0;
}

.docs-section-nav--mobile .docs-section-nav__link {
  inline-size: 100%;
  border-radius: var(--doc-radius-md);
}

.docs-section-nav--mobile .docs-section-nav__link::after {
  display: none;
}

.docs-section-nav--mobile .docs-section-nav__link.is-active {
  background: var(--doc-nav-active-bg);
}

@media (min-width: 1024px) {
  .docs-section-nav--desktop {
    display: block;
    border-block-end: 1px solid var(--vp-c-divider);
  }

  .docs-section-nav--mobile {
    display: none;
  }
}

@media (max-width: 1023px) {
  .docs-section-nav--mobile .docs-section-nav__link {
    min-block-size: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .docs-section-nav__link,
  .docs-section-nav__link::after {
    transition: none;
  }
}
</style>
