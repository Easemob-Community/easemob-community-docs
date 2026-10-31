<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useData, useRouter } from 'vitepress'
import AppIcon from './AppIcon.vue'
import { getProductKey, productOptions } from '../docs-context'

const router = useRouter()
const { page } = useData()
const options = productOptions

const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const open = ref(false)
const dropdownId = useId()

const currentKey = computed(() => getProductKey(page.value.relativePath))
const currentOption = computed(() => (
  options.find(option => option.key === currentKey.value) || options[0]
))

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
}

function openOnHover() {
  if (matchMedia('(min-width: 1024px)').matches)
    open.value = true
}

function closeOnHover() {
  if (matchMedia('(min-width: 1024px)').matches)
    close()
}

function closeAndFocus() {
  close()
  trigger.value?.focus()
}

function switchTo(link: string) {
  close()
  router.go(link)
}

function onPointerDown(event: PointerEvent) {
  if (open.value && !root.value?.contains(event.target as Node))
    close()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value)
    closeAndFocus()
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div
    ref="root"
    class="uikit-docs-switcher"
    @pointerenter="openOnHover"
    @pointerleave="closeOnHover"
    @mouseenter="openOnHover"
    @mouseleave="closeOnHover"
    @focusin="openOnHover"
  >
    <button
      ref="trigger"
      type="button"
      class="uikit-docs-switcher__trigger"
      :class="{ open }"
      :aria-expanded="open"
      :aria-controls="dropdownId"
      :aria-label="`切换 UIKit 文档，当前 ${currentOption.label}`"
      @click="toggle"
    >
      <span>{{ currentOption.label }}</span>
      <svg class="uikit-docs-switcher__chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m4 6 4 4 4-4" />
      </svg>
    </button>

    <Transition name="uikit-docs-dropdown">
      <div v-if="open" class="uikit-docs-switcher__popover">
        <ul :id="dropdownId" class="uikit-docs-switcher__options">
          <li v-for="opt in options" :key="opt.key">
            <a
              :href="opt.link"
              class="uikit-docs-switcher__option"
              :class="{ active: currentKey === opt.key }"
              :aria-current="currentKey === opt.key ? 'page' : undefined"
              @click.prevent="switchTo(opt.link)"
            >
              <span class="uikit-docs-switcher__icon"><AppIcon :name="opt.icon" /></span>
              <span class="uikit-docs-switcher__copy">
                <span class="uikit-docs-switcher__label">{{ opt.label }}</span>
                <span class="uikit-docs-switcher__description">{{ opt.description }}</span>
              </span>
              <svg
                v-if="currentKey === opt.key"
                class="uikit-docs-switcher__check"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            </a>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.uikit-docs-switcher {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.uikit-docs-switcher__trigger {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
  min-height: 36px;
  padding: 6px 12px;
  border: 0;
  border-radius: var(--doc-radius-md);
  background-color: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color var(--doc-motion-fast) var(--doc-motion-ease-standard),
    background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.uikit-docs-switcher__trigger:hover,
.uikit-docs-switcher__trigger.open {
  background-color: var(--doc-nav-hover-bg);
  color: var(--doc-nav-active-text);
}

.uikit-docs-switcher__trigger:focus-visible,
.uikit-docs-switcher__option:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.uikit-docs-switcher__chevron {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--vp-c-text-2);
  transition: transform var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.uikit-docs-switcher__trigger.open .uikit-docs-switcher__chevron {
  transform: rotate(180deg);
}

.uikit-docs-switcher__popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 30;
  min-width: 360px;
  max-width: calc(100vw - 32px);
  padding: var(--doc-space-2);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-lg);
  background-color: var(--vp-c-bg);
  box-shadow: var(--doc-shadow-lg);
  transform-origin: top left;
}

@media (min-width: 1024px) {
  /* 桥接触发器与下拉之间的 8px 空隙，指针移入选项时不会触发 pointerleave 收起 */
  .uikit-docs-switcher__popover::before {
    content: '';
    position: absolute;
    top: -8px;
    right: 0;
    left: 0;
    height: 8px;
  }
}

.uikit-docs-switcher__options {
  margin: 0;
  padding: 0;
  list-style: none;
}

.uikit-docs-switcher__option {
  display: flex;
  gap: var(--doc-space-3);
  align-items: flex-start;
  min-height: 56px;
  padding: 10px;
  border-radius: var(--doc-radius-md);
  color: var(--vp-c-text-1);
  font-size: 0.8125rem;
  text-decoration: none;
  transition: color var(--doc-motion-fast), background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.uikit-docs-switcher__option:hover {
  background-color: var(--vp-c-bg-soft);
}

.uikit-docs-switcher__option.active {
  color: var(--doc-nav-active-text);
}

.uikit-docs-switcher__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: var(--vp-c-text-2);
}

.uikit-docs-switcher__icon .app-icon {
  width: 18px;
  height: 18px;
}

.uikit-docs-switcher__copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.uikit-docs-switcher__label {
  font-weight: 500;
  line-height: 1.4;
}

.uikit-docs-switcher__description {
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.5;
}

.uikit-docs-switcher__check {
  flex: none;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.uikit-docs-dropdown-enter-active,
.uikit-docs-dropdown-leave-active {
  transition:
    opacity var(--doc-motion-fast) var(--doc-motion-ease-standard),
    transform var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.uikit-docs-dropdown-enter-from,
.uikit-docs-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

@media (prefers-reduced-motion: reduce) {
  .uikit-docs-switcher__trigger,
  .uikit-docs-switcher__chevron,
  .uikit-docs-switcher__option,
  .uikit-docs-dropdown-enter-active,
  .uikit-docs-dropdown-leave-active {
    transition: none;
  }
}

@media (max-width: 1023px) {
  .uikit-docs-switcher {
    display: none;
  }

  :global(.site-header__body .uikit-docs-switcher) {
    display: block;
    width: 100%;
    margin: 0 0 16px;
  }

  :global(.site-header__body .uikit-docs-switcher__trigger) {
    width: 100%;
    min-height: 48px;
    font-size: 0.875rem;
  }

  :global(.site-header__body .uikit-docs-switcher__popover) {
    position: static;
    width: 100%;
    min-width: 0;
    margin-top: var(--doc-space-2);
    box-shadow: var(--doc-shadow-sm);
  }

  :global(.site-header__body .uikit-docs-switcher__option) {
    min-height: 44px;
    font-size: 0.875rem;
  }
}
</style>
