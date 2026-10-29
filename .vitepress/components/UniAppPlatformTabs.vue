<script setup lang="ts">
import { nextTick, ref } from 'vue'

const tabs = [
  { id: 'android', label: 'Android' },
  { id: 'harmony', label: 'HarmonyOS' },
] as const

type Platform = (typeof tabs)[number]['id']

const active = ref<Platform>('android')
const tabButtons = ref<HTMLButtonElement[]>([])

function selectPlatform(platform: Platform) {
  active.value = platform
}

function onKeydown(event: KeyboardEvent) {
  const currentIndex = tabs.findIndex(tab => tab.id === active.value)
  let nextIndex: number | undefined

  if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
  if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length
  if (event.key === 'Home') nextIndex = 0
  if (event.key === 'End') nextIndex = tabs.length - 1
  if (nextIndex === undefined) return

  event.preventDefault()
  active.value = tabs[nextIndex].id
  nextTick(() => tabButtons.value[nextIndex]?.focus())
}
</script>

<template>
  <div class="uniapp-platform-tabs">
    <div
      class="uniapp-platform-tabs__nav"
      role="tablist"
      aria-label="选择截图平台"
      @keydown="onKeydown"
    >
      <button
        v-for="tab in tabs"
        :id="`uniapp-platform-tab-${tab.id}`"
        :key="tab.id"
        ref="tabButtons"
        type="button"
        class="uniapp-platform-tabs__tab"
        :class="{ 'is-active': active === tab.id }"
        role="tab"
        :aria-selected="active === tab.id"
        :aria-controls="`uniapp-platform-panel-${tab.id}`"
        :tabindex="active === tab.id ? 0 : -1"
        @click="selectPlatform(tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>

    <template v-for="tab in tabs" :key="tab.id">
      <div
        v-if="active === tab.id"
        :id="`uniapp-platform-panel-${tab.id}`"
        class="uniapp-platform-tabs__panel"
        role="tabpanel"
        :aria-labelledby="`uniapp-platform-tab-${tab.id}`"
      >
        <slot :name="tab.id" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.uniapp-platform-tabs__nav {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: var(--doc-space-5) 0 var(--doc-space-6);
}

.uniapp-platform-tabs__tab {
  min-height: 44px;
  padding: var(--doc-space-2) 20px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    box-shadow var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.uniapp-platform-tabs__tab:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.uniapp-platform-tabs__tab:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.uniapp-platform-tabs__tab.is-active {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  color: var(--doc-nav-active-text);
  box-shadow: var(--doc-shadow-sm);
}

@media (max-width: 640px) {
  .uniapp-platform-tabs__nav {
    gap: var(--doc-space-2);
    margin: var(--doc-space-4) 0 var(--doc-space-5);
  }

  .uniapp-platform-tabs__tab {
    padding: var(--doc-space-2) var(--doc-space-4);
    font-size: 13px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .uniapp-platform-tabs__tab {
    transition: none;
  }
}
</style>
