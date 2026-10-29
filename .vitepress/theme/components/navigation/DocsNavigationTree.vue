<script setup lang="ts">
import type { DefaultTheme } from 'vitepress/theme'
import { ref, useId, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import AppIcon from '../AppIcon.vue'
import { getDocsSidebarIcon, isDocsNavActive } from '../../composables/use-docs-navigation'

const props = withDefaults(defineProps<{
  items: DefaultTheme.SidebarItem[]
  collapsible: boolean
  depth?: number
}>(), {
  depth: 0,
})

const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()
const { page } = useData()
const navId = useId()
const closedGroups = ref(new Set<string>())

function groupKey(item: DefaultTheme.SidebarItem) {
  return `${props.depth}:${item.text}`
}

function isCollapsed(item: DefaultTheme.SidebarItem) {
  return props.collapsible && closedGroups.value.has(groupKey(item))
}

function toggleGroup(item: DefaultTheme.SidebarItem) {
  const next = new Set(closedGroups.value)
  const key = groupKey(item)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  closedGroups.value = next
}

function isActive(item: DefaultTheme.SidebarItem) {
  return isDocsNavActive(page.value.relativePath, item.link)
}

function hasActive(item: DefaultTheme.SidebarItem): boolean {
  return isActive(item) || !!item.items?.some(hasActive)
}

function getIcon(item: DefaultTheme.SidebarItem) {
  return getDocsSidebarIcon(item, props.depth)
}

watch(() => route.path, () => {
  closedGroups.value = new Set()
})
</script>

<template>
  <ul class="docs-navigation-tree" :class="`docs-navigation-tree--depth-${depth}`">
    <li
      v-for="(item, index) in items"
      :key="`${depth}-${item.text}-${index}`"
      class="docs-navigation-tree__item"
      :class="{ 'has-active': hasActive(item), 'is-collapsed': isCollapsed(item) }"
    >
      <div class="docs-navigation-tree__row">
        <a
          v-if="item.link"
          class="docs-navigation-tree__link"
          :class="{ 'is-active': isActive(item) }"
          :href="item.link"
          :target="item.target"
          :rel="item.rel"
          :aria-current="isActive(item) ? 'page' : undefined"
          @click="emit('navigate')"
        >
          <AppIcon :name="getIcon(item)" />
          <span v-html="item.text" />
        </a>
        <button
          v-else-if="collapsible && item.items"
          type="button"
          class="docs-navigation-tree__group docs-navigation-tree__group--button"
          :aria-expanded="!isCollapsed(item)"
          :aria-controls="`${navId}-${index}`"
          @click="toggleGroup(item)"
        >
          <AppIcon :name="getIcon(item)" />
          <span v-html="item.text" />
          <svg class="docs-navigation-tree__chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
        <div v-else class="docs-navigation-tree__group">
          <AppIcon :name="getIcon(item)" />
          <span v-html="item.text" />
        </div>
        <button
          v-if="collapsible && item.link && item.items"
          type="button"
          class="docs-navigation-tree__caret"
          :aria-label="`${isCollapsed(item) ? '展开' : '折叠'}${item.text}`"
          :aria-expanded="!isCollapsed(item)"
          :aria-controls="`${navId}-${index}`"
          @click="toggleGroup(item)"
        >
          <svg class="docs-navigation-tree__chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
      </div>
      <div
        v-if="item.items"
        v-show="!isCollapsed(item)"
        :id="`${navId}-${index}`"
        class="docs-navigation-tree__children"
      >
        <DocsNavigationTree
          :items="item.items"
          :collapsible="collapsible"
          :depth="depth + 1"
          @navigate="emit('navigate')"
        />
      </div>
    </li>
  </ul>
</template>
