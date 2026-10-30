<script setup lang="ts">
import AppIcon from './AppIcon.vue'
</script>

<template>
  <nav class="docs-api-index" aria-label="API 分类">
    <a
      v-for="category in $frontmatter.apiCategories || []"
      :key="category.link"
      class="docs-api-index__item"
      :href="category.link"
    >
      <span class="docs-api-index__icon">
        <AppIcon :name="category.icon" />
      </span>
      <span class="docs-api-index__content">
        <span class="docs-api-index__title">{{ category.text }}</span>
        <span class="docs-api-index__description">{{ category.description }}</span>
      </span>
    </a>
  </nav>
</template>

<style scoped>
.docs-api-index {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--doc-space-4);
  margin-block: var(--doc-space-6);
}

.docs-api-index__item {
  display: flex;
  align-items: flex-start;
  gap: var(--doc-space-3);
  min-width: 0;
  min-height: 44px;
  padding: var(--doc-space-5);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-lg);
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition:
    border-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.docs-api-index__item:hover {
  border-color: var(--vp-c-brand-2);
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.docs-api-index__item:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.docs-api-index__icon {
  flex: 0 0 auto;
  color: var(--vp-c-brand-1);
  font-size: 1.375rem;
  line-height: 1.5;
}

.docs-api-index__content {
  display: flex;
  flex-direction: column;
  gap: var(--doc-space-2);
  min-width: 0;
}

.docs-api-index__title {
  font-weight: 600;
  line-height: 1.5;
}

.docs-api-index__description {
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

@media (min-width: 640px) {
  .docs-api-index {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
