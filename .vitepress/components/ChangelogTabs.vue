<script setup lang="ts">
import { ref } from 'vue'

interface Tab {
  id: string
  label: string
}

const tabs: Tab[] = [
  { id: 'im', label: '@easemob-community/uikit-im' },
  { id: 'core', label: '@easemob-community/uikit-core' },
  // 【一期临时】下线聊天室更新日志 tab，恢复时取消注释（需同步恢复 guide/changelog.md 的 #chatroom 插槽）
  // { id: 'chatroom', label: '@easemob-community/uikit-chatroom' },
  { id: 'sdk-contract', label: 'sdk-contract' },
  { id: 'sdk-websdk5', label: 'sdk-websdk5' },
  { id: 'sdk-webim4', label: 'sdk-webim4' },
]

const active = ref('im')
</script>

<template>
  <div class="changelog-tabs">
    <div class="changelog-tabs__nav" role="tablist">
      <button
        v-for="tab in tabs"
        :id="`changelog-tab-${tab.id}`"
        :key="tab.id"
        class="changelog-tabs__tab"
        :class="{ 'is-active': active === tab.id }"
        role="tab"
        :aria-selected="active === tab.id"
        :aria-controls="`changelog-panel-${tab.id}`"
        :tabindex="active === tab.id ? 0 : -1"
        @click="active = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="changelog-tabs__panels">
      <div
        v-for="tab in tabs"
        :id="`changelog-panel-${tab.id}`"
        :key="tab.id"
        class="changelog-tabs__panel"
        :class="{ 'is-active': active === tab.id }"
        role="tabpanel"
        :aria-labelledby="`changelog-tab-${tab.id}`"
      >
        <slot :name="tab.id" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.changelog-tabs__nav {
  display: flex;
  gap: var(--doc-space-1);
  margin: var(--doc-space-4) 0 var(--doc-space-5);
  padding: var(--doc-space-1);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-md);
  background-color: var(--vp-c-bg-soft);
  overflow-x: auto;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.changelog-tabs__tab {
  flex: 1 0 auto;
  min-height: 40px;
  padding: var(--doc-space-2) var(--doc-space-3);
  white-space: nowrap;
  border: none;
  border-radius: var(--doc-radius-sm);
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    box-shadow var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.changelog-tabs__tab:hover {
  color: var(--vp-c-text-1);
}

.changelog-tabs__tab:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.changelog-tabs__tab.is-active {
  background-color: var(--vp-c-bg);
  color: var(--doc-nav-active-text);
  box-shadow: var(--doc-shadow-sm);
}

.changelog-tabs__panel {
  display: none;
}

.changelog-tabs__panel.is-active {
  display: block;
  animation: changelog-panel-in var(--doc-motion-base) var(--doc-motion-ease-decel);
}

/* 只给新显示的面板做短淡入，不做滑动与交错 */
@keyframes changelog-panel-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .changelog-tabs__tab {
    min-height: 44px;
    padding: var(--doc-space-2);
    font-size: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .changelog-tabs__tab {
    transition: none;
  }

  .changelog-tabs__panel.is-active {
    animation: none;
  }
}
</style>
