<script setup lang="ts">
import { computed } from 'vue'
import { motion } from 'motion-v'
import type { VariantType } from 'motion-v'

const props = defineProps<{ open: boolean }>()

const variants: { [key: string]: VariantType | ((custom: number) => VariantType) } = {
  normal: { rotate: 0, y: 0, opacity: 1 },
  close: (custom: number) => ({
    rotate: custom === 1 ? 45 : custom === 3 ? -45 : 0,
    y: custom === 1 ? 6 : custom === 3 ? -6 : 0,
    opacity: custom === 2 ? 0 : 1,
    transition: { type: 'spring', stiffness: 260, damping: 20 },
  }),
}

const state = computed(() => props.open ? 'close' : 'normal')
</script>

<template>
  <button type="button" class="site-header-toggle" :aria-label="open ? '关闭菜单' : '打开菜单'">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <motion.line x1="4" y1="6" x2="20" y2="6" :variants="variants" :animate="state" :custom="1" />
      <motion.line x1="4" y1="12" x2="20" y2="12" :variants="variants" :animate="state" :custom="2" />
      <motion.line x1="4" y1="18" x2="20" y2="18" :variants="variants" :animate="state" :custom="3" />
    </svg>
  </button>
</template>

<style scoped>
.site-header-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 8px;
  border-radius: var(--doc-radius-md);
  background: transparent;
  color: var(--vp-c-text-1);
  cursor: pointer;
}

.site-header-toggle svg {
  width: 20px;
  height: 20px;
}

.site-header-toggle:hover {
  background: var(--doc-nav-hover-bg);
}

.site-header-toggle:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
</style>
