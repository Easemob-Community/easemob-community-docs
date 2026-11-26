<script setup lang="ts">
import { computed, nextTick, ref, useSlots, watch } from 'vue'
import { PLATFORM_KEYS, getPlatformLabel, normalizePlatform } from '../support/platforms.mjs'
import { usePlatformTabs } from '../theme/composables/use-platform-tabs.mjs'

/**
 * 平台切换容器。
 * - 平台集合由 props 声明并与具名 slot 求交集，缺失的平台既不出现 tab 也不渲染面板；
 * - 非活动面板保留在 DOM（hidden + inert + aria-hidden），让锚点、页内查找和
 *   「目录跟随可见内容」都能工作；真正隐藏只依赖 hidden 属性，不写 display: none。
 * - 偏好、URL 与跨标签页同步由 usePlatformTabs 负责。
 */
const props = withDefaults(defineProps<{
  platforms?: string
  default?: string
  persist?: boolean
  syncQuery?: boolean
  label?: string
}>(), {
  platforms: 'android,harmony',
  default: '',
  persist: true,
  syncQuery: true,
  label: '选择平台',
})

const slots = useSlots()

const requestedPlatforms = computed(() => {
  const parsed = props.platforms
    .split(',')
    .map(value => normalizePlatform(value))
    .filter((value): value is string => Boolean(value))

  return parsed.length ? parsed : [...PLATFORM_KEYS]
})

const available = computed(() => {
  const withSlots = requestedPlatforms.value.filter(key => Boolean(slots[key]))
  if (withSlots.length)
    return withSlots

  console.warn('[UniAppPlatformTabs] 没有匹配的平台 slot，组件不会渲染平台切换。')

  return []
})

const fallback = computed(() => {
  const requested = normalizePlatform(props.default)
  if (requested && available.value.includes(requested))
    return requested

  return available.value[0]
})

const tabs = computed(() => available.value.map(key => ({
  id: key,
  label: getPlatformLabel(key),
})))

const { platform, setPlatform } = usePlatformTabs({
  available: () => available.value,
  fallback: () => fallback.value,
  persist: () => props.persist,
  syncQuery: () => props.syncQuery,
})

const active = computed(() => platform.value)
const tabButtons = ref<HTMLButtonElement[]>([])

watch(available, (list) => {
  if (!list.length || list.includes(platform.value))
    return

  setPlatform(fallback.value ?? list[0], 'init')
})

function selectPlatform(next: string) {
  setPlatform(next)
}

function onKeydown(event: KeyboardEvent) {
  const total = tabs.value.length
  if (!total)
    return

  const currentIndex = tabs.value.findIndex(tab => tab.id === active.value)
  let nextIndex: number | undefined

  if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + total) % total
  if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % total
  if (event.key === 'Home') nextIndex = 0
  if (event.key === 'End') nextIndex = total - 1
  if (nextIndex === undefined)
    return

  event.preventDefault()
  const next = tabs.value[nextIndex]
  if (!next)
    return

  setPlatform(next.id)
  void nextTick(() => tabButtons.value[nextIndex]?.focus())
}
</script>

<template>
  <div
    v-if="tabs.length"
    class="uniapp-platform-tabs"
    data-platform-tabs
    :data-platform="active"
  >
    <div
      class="uniapp-platform-tabs__nav"
      role="tablist"
      :aria-label="label"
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

    <div
      v-for="tab in tabs"
      :id="`uniapp-platform-panel-${tab.id}`"
      :key="`panel-${tab.id}`"
      class="uniapp-platform-tabs__panel"
      role="tabpanel"
      :aria-labelledby="`uniapp-platform-tab-${tab.id}`"
      :data-platform-panel="tab.id"
      :hidden="active !== tab.id"
      :inert="active !== tab.id ? true : undefined"
      :aria-hidden="active !== tab.id ? 'true' : undefined"
    >
      <slot :name="tab.id" />
    </div>
  </div>
</template>

<style scoped>
.uniapp-platform-tabs {
  min-width: 0;
}

.uniapp-platform-tabs__nav {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: var(--doc-space-5) 0 var(--doc-space-6);
}

.uniapp-platform-tabs__panel[hidden] {
  display: none;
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
