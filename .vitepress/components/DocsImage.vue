<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  src: string
  alt: string
  width: number
  height: number
  eager?: boolean
}>(), {
  eager: false,
})

const status = ref<'loading' | 'loaded' | 'error'>('loading')
const image = ref<HTMLImageElement>()

const layout = computed(() => props.width / props.height < 0.7 ? 'portrait' : 'landscape')
const imageStyle = computed(() => ({
  '--docs-image-ratio': `${props.width} / ${props.height}`,
  '--docs-image-natural-width': `${props.width}px`,
}))

watch(() => props.src, () => {
  status.value = 'loading'
})

onMounted(() => {
  if (!image.value?.complete) return
  status.value = image.value.naturalWidth > 0 ? 'loaded' : 'error'
})
</script>

<template>
  <span
    class="docs-image"
    :class="[`docs-image--${layout}`, `is-${status}`]"
    :style="imageStyle"
    :aria-busy="status === 'loading'"
  >
    <img
      v-if="status !== 'error'"
      ref="image"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : undefined"
      decoding="async"
      @load="status = 'loaded'"
      @error="status = 'error'"
    >
    <span v-else class="docs-image__fallback" role="status">
      图片加载失败：{{ alt }}
    </span>
  </span>
</template>

<style scoped>
.docs-image {
  display: block;
  width: 100%;
  max-width: var(--docs-image-natural-width);
  aspect-ratio: var(--docs-image-ratio);
  margin: var(--doc-space-4) auto var(--doc-space-6);
  border-radius: var(--doc-radius-md);
}

.docs-image--portrait {
  max-width: 280px;
}

.docs-image img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  aspect-ratio: var(--docs-image-ratio);
  margin: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: inherit;
  background-color: var(--vp-c-bg-soft);
  box-shadow: var(--doc-shadow-sm);
  object-fit: contain;
}

.docs-image.is-loading {
  background-color: var(--vp-c-bg-soft);
}

.docs-image.is-error {
  max-width: 100%;
  aspect-ratio: auto;
}

.docs-image__fallback {
  display: grid;
  place-items: center;
  min-height: 120px;
  padding: var(--doc-space-4);
  border: 1px dashed var(--vp-c-divider);
  border-radius: inherit;
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  text-align: center;
}

:global(.doc-table-wrapper .docs-image) {
  margin: var(--doc-space-2) auto;
}
</style>
