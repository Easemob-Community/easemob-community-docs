<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useData } from 'vitepress'
import DocsRepoLinks from '../DocsRepoLinks.vue'
import DocsTocItem from './DocsTocItem.vue'
import { useDocsToc } from '../../composables/use-docs-toc'

const props = withDefaults(defineProps<{
  drawer?: boolean
}>(), {
  drawer: false,
})

const emit = defineEmits<{ navigate: [link: string] }>()
const { theme } = useData()
const container = ref<HTMLElement>()
const titleId = useId()
const { headers, activeHash, markerTop } = useDocsToc(container)
const title = computed(() => {
  const outline = theme.value.outline
  if (outline && typeof outline === 'object' && !Array.isArray(outline) && outline.label)
    return outline.label
  return theme.value.outlineTitle || '本页目录'
})

function onNavigate(link: string) {
  if (!props.drawer) {
    const id = decodeURIComponent(link.slice(1))
    document.getElementById(id)?.focus({ preventScroll: true })
  }
  emit('navigate', link)
}
</script>

<template>
  <nav
    v-if="headers.length"
    ref="container"
    class="docs-toc"
    :class="{ 'docs-toc--drawer': drawer }"
    :aria-labelledby="titleId"
  >
    <h2 :id="titleId" class="docs-toc__title ignore-header">{{ title }}</h2>
    <div class="docs-toc__track">
      <span class="docs-toc__marker" :style="{ top: `${markerTop}px` }" aria-hidden="true" />
      <DocsTocItem :headers="headers" :active-hash="activeHash" root @navigate="onNavigate" />
    </div>
    <div class="docs-toc__resources">
      <DocsRepoLinks variant="aside" />
      <a class="docs-toc__community" href="/">社区首页</a>
    </div>
  </nav>
</template>
