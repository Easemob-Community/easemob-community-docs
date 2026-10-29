<script setup lang="ts">
import DocsNavigationTree from './DocsNavigationTree.vue'
import { useDocsNavigation } from '../../composables/use-docs-navigation'

withDefaults(defineProps<{
  mobile?: boolean
}>(), {
  mobile: false,
})

const emit = defineEmits<{ navigate: [] }>()
const { currentSection, sectionSidebar } = useDocsNavigation()
</script>

<template>
  <aside class="docs-sidebar" :class="{ 'docs-sidebar--mobile': mobile }" aria-label="文档页面导航">
    <h2 v-if="mobile && currentSection" class="docs-sidebar__title ignore-header">{{ currentSection.label }}</h2>
    <DocsNavigationTree :items="sectionSidebar" :collapsible="mobile" @navigate="emit('navigate')" />
  </aside>
</template>
