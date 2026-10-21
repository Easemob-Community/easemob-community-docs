<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useData, useRouter } from 'vitepress'

const router = useRouter()
const { page } = useData()

const options = [
  { key: 'im', label: '单群聊 UIKit', link: '/' },
  { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/' },
  // { key: 'chatroom', label: '聊天室 UIKit', link: '/chatroom/' },
] as const

type OptionKey = 'im' | 'uniapp' | 'chatroom'

const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const open = ref(false)
const dropdownId = useId()

const currentKey = computed<OptionKey>(() => {
  if (page.value.relativePath.startsWith('uniapp/'))
    return 'uniapp'
  if (page.value.relativePath.startsWith('chatroom/'))
    return 'chatroom'
  return 'im'
})

const currentOption = computed(() => (
  options.find(option => option.key === currentKey.value) || options[0]
))

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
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
  <div ref="root" class="uikit-docs-switcher">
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
        <p class="uikit-docs-switcher__title">选择产品文档</p>
        <ul :id="dropdownId" class="uikit-docs-switcher__options">
          <li v-for="opt in options" :key="opt.key">
            <a
              :href="opt.link"
              class="uikit-docs-switcher__option"
              :class="{ active: currentKey === opt.key }"
              :aria-current="currentKey === opt.key ? 'page' : undefined"
              @click.prevent="switchTo(opt.link)"
            >
              <span>{{ opt.label }}</span>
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
  margin-left: 16px;
}

.uikit-docs-switcher__trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 4px 10px 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
}

.uikit-docs-switcher__trigger:hover,
.uikit-docs-switcher__trigger.open {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg-soft);
}

.uikit-docs-switcher__trigger.open {
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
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
  transition: transform 160ms ease;
}

.uikit-docs-switcher__trigger.open .uikit-docs-switcher__chevron {
  transform: rotate(180deg);
}

.uikit-docs-switcher__popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 30;
  min-width: 208px;
  padding: 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background-color: var(--vp-c-bg);
  box-shadow: var(--vp-shadow-3);
  transform-origin: top left;
}

.uikit-docs-switcher__title {
  margin: 0;
  padding: 6px 10px 7px;
  color: var(--vp-c-text-2);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.4;
}

.uikit-docs-switcher__options {
  margin: 0;
  padding: 0;
  list-style: none;
}

.uikit-docs-switcher__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 40px;
  padding: 8px 10px;
  border-radius: 8px;
  color: var(--vp-c-text-1);
  font-size: 13px;
  text-decoration: none;
  transition: background-color 160ms ease;
}

.uikit-docs-switcher__option:hover {
  background-color: var(--vp-c-bg-soft);
}

.uikit-docs-switcher__option.active {
  background-color: var(--vp-c-brand-soft);
  font-weight: 600;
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
  transition: opacity 140ms ease, transform 140ms ease;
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

@media (max-width: 767px) {
  .uikit-docs-switcher {
    display: none;
  }

  :global(.VPNavScreen .uikit-docs-switcher) {
    display: block;
    width: 100%;
    margin: 0 0 16px;
  }

  :global(.VPNavScreen .uikit-docs-switcher__trigger) {
    width: 100%;
    min-height: 48px;
    font-size: 14px;
  }

  :global(.VPNavScreen .uikit-docs-switcher__popover) {
    position: static;
    width: 100%;
    margin-top: 8px;
    box-shadow: var(--vp-shadow-2);
  }

  :global(.VPNavScreen .uikit-docs-switcher__option) {
    min-height: 44px;
    font-size: 14px;
  }
}
</style>
