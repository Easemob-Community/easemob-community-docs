<script setup lang="ts">
import type { DocsTocEntry } from '../../docs-toc'

withDefaults(defineProps<{
  headers: DocsTocEntry[]
  activeHash: string | null
  root?: boolean
}>(), {
  root: false,
})

const emit = defineEmits<{ navigate: [link: string] }>()
</script>

<template>
  <ul class="docs-toc__list" :class="root ? 'docs-toc__list--root' : 'docs-toc__list--nested'">
    <li v-for="item in headers" :key="item.link" class="docs-toc__item">
      <a
        class="docs-toc__link"
        :class="{ 'is-active': activeHash === item.link }"
        :href="item.link"
        :title="item.title"
        :aria-current="activeHash === item.link ? 'location' : undefined"
        @click="emit('navigate', item.link)"
      >{{ item.title }}</a>
      <DocsTocItem
        v-if="item.children?.length"
        :headers="item.children"
        :active-hash="activeHash"
        @navigate="emit('navigate', $event)"
      />
    </li>
  </ul>
</template>
