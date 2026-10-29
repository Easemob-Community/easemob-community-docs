<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const SCROLL_THRESHOLD = 400
const visible = ref(false)

function updateVisibility() {
  visible.value = window.scrollY >= SCROLL_THRESHOLD
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
}

onMounted(() => {
  updateVisibility()
  window.addEventListener('scroll', updateVisibility, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateVisibility)
})
</script>

<template>
  <Transition name="back-to-top">
    <button
      v-if="visible"
      type="button"
      class="back-to-top"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m6 15 6-6 6 6" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: var(--doc-space-5);
  bottom: var(--doc-space-5);
  z-index: 20;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-pill);
  background: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  box-shadow: var(--doc-shadow-lg);
  cursor: pointer;
  transition: background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.back-to-top:hover {
  background: var(--vp-c-bg-soft);
}

.back-to-top:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.back-to-top-enter-active,
.back-to-top-leave-active {
  transition:
    opacity var(--doc-motion-base) var(--doc-motion-ease-standard),
    transform var(--doc-motion-base) var(--doc-motion-ease-standard);
}

.back-to-top-enter-from,
.back-to-top-leave-to {
  opacity: 0;
  transform: translateY(var(--doc-space-2));
}

@media (max-width: 767px) {
  .back-to-top {
    right: var(--doc-space-4);
    bottom: var(--doc-space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-to-top,
  .back-to-top-enter-active,
  .back-to-top-leave-active {
    transition: none;
  }
}
</style>
