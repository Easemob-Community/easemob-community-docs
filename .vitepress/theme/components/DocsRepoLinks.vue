<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import AppIcon from './AppIcon.vue'
import AppTooltip from './navigation/AppTooltip.vue'
import { getDocsContributionUrl, getProductRepository } from '../docs-context'

withDefaults(defineProps<{
  variant?: 'header' | 'aside'
}>(), {
  variant: 'header',
})

const { page, theme, frontmatter } = useData()
const repositoryUrl = computed(() => getProductRepository(page.value.relativePath))
const contributionUrl = computed(() => (
  getDocsContributionUrl(page.value, theme.value.editLink, frontmatter.value)
))
</script>

<template>
  <div class="docs-repo-links" :class="`docs-repo-links--${variant}`">
    <AppTooltip v-if="variant === 'header'" text="GitHub 仓库">
      <a
        :href="repositoryUrl"
        class="docs-repo-links__link docs-repo-links__repository"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub 仓库"
      ><AppIcon name="github" /></a>
    </AppTooltip>
    <a
      v-else
      :href="repositoryUrl"
      class="docs-repo-links__link docs-repo-links__repository"
      target="_blank"
      rel="noreferrer"
    ><AppIcon name="github" /><span>GitHub</span><AppIcon name="arrow-up-right" /></a>
    <a
      v-if="contributionUrl"
      :href="contributionUrl"
      class="docs-repo-links__link docs-repo-links__contribution"
      target="_blank"
      rel="noreferrer"
    ><AppIcon v-if="variant === 'aside'" name="arrow-up-right" /><span>PR 更正文档</span></a>
  </div>
</template>

<style scoped>
.docs-repo-links {
  display: inline-flex;
  align-items: center;
  gap: var(--doc-space-1);
}

.docs-repo-links__link {
  display: inline-flex;
  gap: var(--doc-space-2);
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 6px 8px;
  border-radius: var(--doc-radius-md);
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--doc-motion-fast), background-color var(--doc-motion-fast);
}

.docs-repo-links__link:hover {
  background: var(--doc-nav-hover-bg);
  color: var(--doc-nav-active-text);
}

.docs-repo-links__link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.docs-repo-links__repository :deep(.app-icon:first-child) {
  width: 20px;
  height: 20px;
}

.docs-repo-links--aside {
  flex-direction: column;
  align-items: stretch;
  width: 100%;
}

.docs-repo-links--aside .docs-repo-links__link {
  justify-content: flex-start;
  min-height: 32px;
  padding-inline: 0;
}

.docs-repo-links--aside .docs-repo-links__repository :deep(.app-icon:last-child) {
  width: 14px;
  height: 14px;
  margin-left: auto;
}

@media (max-width: 1279px) {
  .docs-repo-links--header .docs-repo-links__contribution {
    display: none;
  }
}

@media (max-width: 1023px) {
  .docs-repo-links--header {
    display: none;
  }

  :global(.site-header__body .docs-repo-links--header) {
    display: flex;
    margin-top: var(--doc-space-4);
    padding-top: var(--doc-space-4);
    border-top: 1px solid var(--vp-c-divider);
  }

  :global(.site-header__body .docs-repo-links--header .docs-repo-links__link) {
    flex: 1;
    min-height: 44px;
    border: 1px solid var(--vp-c-divider);
  }

  :global(.site-header__body .docs-repo-links--header .docs-repo-links__contribution) {
    display: inline-flex;
  }
}
</style>
