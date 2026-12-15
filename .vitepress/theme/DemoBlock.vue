<script setup lang="ts">
import { defineAsyncComponent, onErrorCaptured, ref } from 'vue'
import { AntdTheme } from 'vite-plugin-vitepress-demo/theme'

defineProps<{
  src: string
  title?: string
  desc?: string
  raw?: boolean
}>()

// 即使演示关闭 auto-init，Provider 挂载时也需要已经注册的适配器。
// 演示使用本地数据，需要在组件挂载前注册离线适配器。
const DemoPreview = defineAsyncComponent(async () => {
  await import('./demo-adapter')
  return AntdTheme
})

const failed = ref(false)
onErrorCaptured((error) => {
  console.error('[docs demo]', error)
  failed.value = true
  return false
})
</script>

<template>
  <ClientOnly>
    <p v-if="failed" class="demo-block-error" role="status">
      {{ title ? `「${title}」` : '演示' }}暂时无法显示。请刷新页面后重试。
    </p>
    <DemoPreview v-else :src="src" :title="title" :desc="desc" :raw="raw" />
    <template #fallback>
      <div class="demo-block-loading" aria-hidden="true" />
    </template>
  </ClientOnly>
</template>

<style scoped>
.demo-block-loading {
  min-height: 48px;
  margin: 0 0 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-md);
}

.demo-block-error {
  padding: 12px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-md);
  color: var(--vp-c-text-2);
}
</style>
