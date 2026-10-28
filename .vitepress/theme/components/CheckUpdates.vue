<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { EmPopup } from '@easemob-community/uikit-im'
import { useCheckUpdates } from '../useCheckUpdates.mjs'

const { hasUpdate, startPolling, stopPolling, confirmUpdate } = useCheckUpdates({ interval: 1 })
const titleId = useId()
const refreshButton = ref<HTMLButtonElement>()

watch(hasUpdate, async (visible) => {
  if (!visible) return
  await nextTick()
  const dialog = document.querySelector<HTMLElement>('.check-updates .uikit-popup__content')
  dialog?.setAttribute('aria-labelledby', titleId)
  refreshButton.value?.focus()
})

function handleDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab' && hasUpdate.value) {
    event.preventDefault()
    refreshButton.value?.focus()
  }
}

onMounted(startPolling)
onBeforeUnmount(stopPolling)
</script>

<template>
  <ClientOnly>
    <EmPopup
      :show="hasUpdate"
      position="center"
      :close-on-click-overlay="false"
      :close-on-esc="false"
      class="check-updates"
      @keydown="handleDialogKeydown"
    >
      <div class="check-updates__content">
        <div class="check-updates__header">
          <h2 :id="titleId" class="check-updates__title">新版本可用</h2>
        </div>
        <p class="check-updates__description">检测到新版本已发布，刷新页面以获取最新体验。</p>
        <div class="check-updates__footer">
          <button
            ref="refreshButton"
            type="button"
            class="check-updates__button"
            autofocus
            @click="confirmUpdate"
          >
            刷新
          </button>
        </div>
      </div>
    </EmPopup>
  </ClientOnly>
</template>

<style scoped>
.check-updates :deep(.uikit-popup__content) {
  padding: 0;
  border-radius: var(--doc-radius-lg);
  background: var(--vp-c-bg);
  box-shadow: var(--doc-shadow-lg);
}

.check-updates__content {
  width: min(320px, calc(100vw - 48px));
  padding: var(--doc-space-5);
  box-sizing: border-box;
}

.check-updates__header {
  margin-bottom: var(--doc-space-3);
}

.check-updates__title {
  margin: 0;
  color: var(--vp-c-text-1);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.5;
}

.check-updates__description {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.6;
}

.check-updates__footer {
  display: flex;
  margin-top: var(--doc-space-5);
}

.check-updates__button {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--doc-space-3);
  border: none;
  border-radius: var(--doc-radius-pill);
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font-size: 0.875rem;
  cursor: pointer;
  transition: background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.check-updates__button:hover {
  background: var(--vp-c-brand-2);
}

.check-updates__button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .check-updates__button {
    transition: none;
  }
}
</style>
