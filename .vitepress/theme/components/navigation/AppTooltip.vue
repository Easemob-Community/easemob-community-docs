<script setup lang="ts">
import { useId } from 'vue'

defineProps<{
  text: string
  kbds?: string[]
}>()

const tooltipId = useId()
</script>

<template>
  <span class="app-tooltip" :aria-describedby="tooltipId">
    <slot />
    <span :id="tooltipId" class="app-tooltip__content" role="tooltip">
      <span>{{ text }}</span>
      <span v-if="kbds?.length" class="app-tooltip__keys">
        <kbd v-for="key in kbds" :key="key">{{ key }}</kbd>
      </span>
    </span>
  </span>
</template>

<style scoped>
.app-tooltip {
  position: relative;
  display: inline-flex;
}

.app-tooltip__content {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  z-index: 70;
  display: flex;
  gap: var(--doc-space-2);
  align-items: center;
  padding: 5px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-sm);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.75rem;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, -3px);
  transition: opacity var(--doc-motion-fast), transform var(--doc-motion-fast);
}

.app-tooltip:hover .app-tooltip__content,
.app-tooltip:focus-within .app-tooltip__content {
  opacity: 1;
  transform: translate(-50%, 0);
}

.app-tooltip__keys {
  display: inline-flex;
  gap: 2px;
}

.app-tooltip__content kbd {
  min-width: 18px;
  padding: 1px 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
  background: var(--vp-c-bg-soft);
  font-family: inherit;
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .app-tooltip__content {
    transition: none;
  }
}
</style>
