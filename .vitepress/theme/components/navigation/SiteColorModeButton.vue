<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted } from 'vue'
import { useData } from 'vitepress'
import AppTooltip from './AppTooltip.vue'

const { isDark } = useData()
const toggleAppearance = inject<(event: MouseEvent) => void>('toggle-appearance', () => {})
const label = computed(() => isDark.value ? '切换至浅色模式' : '切换至暗色模式')
const icon = computed(() => isDark.value ? 'sun' : 'moon')

function toggle(event: MouseEvent) {
  toggleAppearance(event)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 'd' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
  event.preventDefault()
  isDark.value = !isDark.value
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <AppTooltip :text="label" :kbds="['d']">
    <button type="button" class="site-color-mode" :aria-label="label" @click="toggle">
      <svg v-if="icon === 'moon'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
      </svg>
      <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
      </svg>
    </button>
  </AppTooltip>
</template>

<style scoped>
.site-color-mode {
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

.site-color-mode svg {
  width: 20px;
  height: 20px;
}

.site-color-mode:hover {
  background: var(--doc-nav-hover-bg);
}

.site-color-mode:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
</style>
