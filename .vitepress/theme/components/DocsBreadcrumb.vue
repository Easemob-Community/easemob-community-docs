<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { getDocsSection, getProductKey, productOptions } from '../docs-context'

const { page } = useData()

const breadcrumbs = computed(() => {
  const product = productOptions.find(option => option.key === getProductKey(page.value.relativePath))
  const section = getDocsSection(page.value.relativePath)
  if (!product || !section) return []

  return [
    { label: product.label, link: product.link },
    { label: section.label, link: section.link },
    { label: page.value.title },
  ]
})
</script>

<template>
  <nav v-if="breadcrumbs.length" class="docs-breadcrumb" aria-label="面包屑">
    <ol>
      <li v-for="item in breadcrumbs" :key="`${item.label}-${item.link || 'current'}`">
        <a v-if="item.link" :href="item.link">{{ item.label }}</a>
        <span v-else aria-current="page">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.docs-breadcrumb {
  margin-block-end: 1.25rem;
  color: var(--vp-c-text-3);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.docs-breadcrumb ol {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 0.625rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.docs-breadcrumb li {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.docs-breadcrumb li:not(:last-child)::after {
  content: '/';
  color: var(--vp-c-divider);
}

.docs-breadcrumb a {
  color: var(--vp-c-text-2);
  text-decoration: none;
}

.docs-breadcrumb a:hover {
  color: var(--vp-c-brand-1);
}

.docs-breadcrumb a:focus-visible {
  border-radius: 0.25rem;
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 0.1875rem;
}

.docs-breadcrumb [aria-current='page'] {
  overflow-wrap: anywhere;
  color: var(--vp-c-text-1);
}
</style>
