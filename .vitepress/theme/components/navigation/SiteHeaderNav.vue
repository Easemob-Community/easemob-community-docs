<script setup lang="ts">
import type { DefaultTheme } from 'vitepress/theme'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { isNavItemActive } from '../../docs-navigation'

withDefaults(defineProps<{
  items: readonly DefaultTheme.NavItem[]
  variant?: 'desktop' | 'mobile'
}>(), {
  variant: 'desktop',
})

const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()
const { page } = useData()
const root = ref<HTMLElement>()
const openIndex = ref<number | null>(null)
const currentHash = ref(route.hash)

function isItemActive(item: DefaultTheme.NavItem): boolean {
  return isNavItemActive(item, {
    relativePath: page.value.relativePath,
    routePath: route.path,
    hash: currentHash.value,
  })
}

function syncHash() {
  if (typeof window !== 'undefined')
    currentHash.value = window.location.hash
}

function toggleGroup(index: number) {
  openIndex.value = openIndex.value === index ? null : index
}

function setGroupOpen(index: number, open: boolean) {
  openIndex.value = open ? index : null
}

function onPointerDown(event: PointerEvent) {
  if (openIndex.value !== null && !root.value?.contains(event.target as Node))
    openIndex.value = null
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') openIndex.value = null
}

watch(() => route.path, () => {
  openIndex.value = null
  syncHash()
})

watch(() => route.hash, (value) => {
  currentHash.value = value
})

onMounted(() => {
  syncHash()
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('hashchange', syncHash)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('hashchange', syncHash)
})
</script>

<template>
  <nav ref="root" class="site-header-nav" :class="`site-header-nav--${variant}`" aria-label="全站导航">
    <ul class="site-header-nav__list">
      <template v-for="(item, index) in items" :key="item.text">
        <li
          class="site-header-nav__item"
          @pointerenter="variant === 'desktop' && 'items' in item && setGroupOpen(index, true)"
          @pointerleave="variant === 'desktop' && 'items' in item && setGroupOpen(index, false)"
        >
          <a
            v-if="'link' in item"
            class="site-header-nav__link"
            :class="{ 'is-active': isItemActive(item) }"
            :href="item.link"
            :target="item.target"
            :rel="item.rel"
            :aria-current="isItemActive(item) ? 'page' : undefined"
            @click="emit('navigate')"
          >{{ item.text }}</a>
          <template v-else>
            <button
              type="button"
              class="site-header-nav__link site-header-nav__trigger"
              :class="{ 'is-active': isItemActive(item) }"
              :aria-expanded="openIndex === index"
              :aria-controls="`${variant}-nav-group-${index}`"
              @click="toggleGroup(index)"
            >
              <span>{{ item.text }}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
            </button>
            <ul
              v-show="openIndex === index"
              :id="`${variant}-nav-group-${index}`"
              class="site-header-nav__dropdown"
            >
              <li v-for="child in item.items" :key="child.text">
                <a
                  v-if="'link' in child"
                  class="site-header-nav__dropdown-link"
                  :class="{ 'is-active': isItemActive(child) }"
                  :href="child.link"
                  :target="child.target"
                  :rel="child.rel"
                  :aria-current="isItemActive(child) ? 'page' : undefined"
                  @click="emit('navigate')"
                >{{ child.text }}</a>
              </li>
            </ul>
          </template>
        </li>
        <li v-if="index === 0" class="site-header-nav__item site-header-nav__after-leading">
          <slot name="after-leading" />
        </li>
      </template>
    </ul>
  </nav>
</template>

<style scoped>
.site-header-nav__list,
.site-header-nav__dropdown {
  margin: 0;
  padding: 0;
  list-style: none;
}

.site-header-nav__item {
  position: relative;
}

.site-header-nav__link {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-height: 36px;
  padding: 6px 12px;
  border-radius: var(--doc-radius-md);
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--doc-motion-fast), background-color var(--doc-motion-fast);
}

.site-header-nav__link:hover,
.site-header-nav__link.is-active {
  color: var(--doc-nav-active-text);
}

.site-header-nav__link.is-active {
  font-weight: 600;
}

.site-header-nav__trigger {
  background: transparent;
  cursor: pointer;
}

.site-header-nav__trigger svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}

.site-header-nav__dropdown-link {
  display: block;
  padding: 10px 12px;
  border-radius: var(--doc-radius-md);
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  text-decoration: none;
}

.site-header-nav__dropdown-link:hover,
.site-header-nav__dropdown-link.is-active {
  background: var(--doc-nav-hover-bg);
  color: var(--doc-nav-active-text);
}

.site-header-nav__link:focus-visible,
.site-header-nav__dropdown-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.site-header-nav--desktop > .site-header-nav__list {
  display: flex;
  align-items: center;
}

.site-header-nav--desktop .site-header-nav__dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 50;
  min-width: 200px;
  padding: 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--doc-radius-lg);
  background: var(--vp-c-bg);
  box-shadow: var(--doc-shadow-lg);
}

/* 桥接触发器与下拉之间的 8px 空隙，指针移入选项时不会触发 pointerleave 收起 */
.site-header-nav--desktop .site-header-nav__dropdown::before {
  content: '';
  position: absolute;
  top: -8px;
  right: 0;
  left: 0;
  height: 8px;
}

.site-header-nav--mobile .site-header-nav__link {
  display: flex;
  justify-content: space-between;
  min-height: 44px;
  padding-inline: var(--doc-space-3);
}

.site-header-nav--mobile .site-header-nav__trigger {
  width: 100%;
}

.site-header-nav--mobile .site-header-nav__dropdown {
  padding-left: var(--doc-space-4);
}

@media (max-width: 1023px) {
  .site-header-nav--desktop {
    display: none;
  }
}

@media (min-width: 1024px) {
  .site-header-nav--mobile {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-header-nav__link {
    transition: none;
  }
}
</style>
