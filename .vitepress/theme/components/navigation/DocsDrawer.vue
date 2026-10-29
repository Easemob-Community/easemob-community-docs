<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { inBrowser, useRoute } from 'vitepress'
import { activeDrawers, applyDrawerPageState } from '../../docs-drawer'

const props = defineProps<{
  open: boolean
  side: 'left' | 'right'
  title: string
}>()

const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const route = useRoute()
const rendered = ref(false)
const drawer = ref<HTMLElement>()
const scroller = ref<HTMLElement>()
const sheet = ref<HTMLElement>()
let observer: IntersectionObserver | undefined
let triggerElement: HTMLElement | null = null
let phase: 'opening' | 'open' | 'closing' = 'closing'
let operation = 0

function syncPageState() {
  const shell = document.querySelector<HTMLElement>('.site-shell')
  applyDrawerPageState(activeDrawers.size, shell, document.body)
}

function supportsPopover(element: HTMLElement): element is HTMLElement & {
  showPopover: () => void
  hidePopover: () => void
} {
  return typeof element.showPopover === 'function'
}

function openPosition() {
  return props.side === 'left' ? 0 : scroller.value?.clientWidth ?? 0
}

function closedPosition() {
  return props.side === 'left' ? scroller.value?.clientWidth ?? 0 : 0
}

async function openDrawer() {
  const current = ++operation
  rendered.value = true
  phase = 'opening'
  triggerElement = document.activeElement as HTMLElement | null
  await nextTick()
  if (current !== operation || !drawer.value || !scroller.value || !sheet.value) return

  const element = drawer.value
  if (supportsPopover(element)) element.showPopover()
  else element.classList.add('is-fallback-open')
  activeDrawers.add(element)
  syncPageState()

  scroller.value.scrollTo({ left: closedPosition(), behavior: 'instant' as ScrollBehavior })
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  if (current !== operation || !scroller.value) return
  scroller.value.scrollTo({ left: openPosition(), behavior: 'auto' })
}

function finishClose() {
  if (!rendered.value) return
  phase = 'closing'
  const element = drawer.value
  if (element) {
    if (supportsPopover(element)) element.hidePopover()
    element.classList.remove('is-fallback-open')
    activeDrawers.delete(element)
  }
  rendered.value = false
  syncPageState()
  if (props.open) emit('update:open', false)
  if (activeDrawers.size === 0) triggerElement?.focus()
}

function closeDrawer() {
  ++operation
  phase = 'closing'
  if (!rendered.value || !scroller.value) return
  if (drawer.value && !supportsPopover(drawer.value)) {
    finishClose()
    return
  }
  scroller.value.scrollTo({ left: closedPosition(), behavior: 'auto' })
}

function requestClose() {
  emit('update:open', false)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) {
    event.preventDefault()
    requestClose()
  }
}

function onBackdropClick(event: MouseEvent) {
  if (!sheet.value?.contains(event.target as Node)) requestClose()
}

function onScroll() {
  if (!scroller.value || !sheet.value || CSS.supports('animation-timeline: scroll()')) return
  const width = sheet.value.offsetWidth || 1
  const ratio = props.side === 'left'
    ? 1 - scroller.value.scrollLeft / width
    : scroller.value.scrollLeft / width
  drawer.value?.style.setProperty('--drawer-backdrop', String(Math.max(0, Math.min(1, ratio))))
}

watch(() => props.open, open => {
  if (open) void openDrawer()
  else closeDrawer()
}, { immediate: true })

watch(() => route.path, () => {
  if (props.open) emit('update:open', false)
})

onMounted(async () => {
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  if (!drawer.value || !sheet.value) return
  const threshold = 1 / window.innerWidth
  observer = new IntersectionObserver(entries => {
    const entry = entries.at(-1)
    if (!entry) return
    if (entry.intersectionRatio === 1 && phase !== 'closing') {
      phase = 'open'
      sheet.value?.focus()
    }
    if (entry.intersectionRatio < threshold && phase !== 'opening') finishClose()
  }, { root: drawer.value, threshold: [threshold, 1] })
  observer.observe(sheet.value)
})

onBeforeUnmount(() => {
  ++operation
  observer?.disconnect()
  document.removeEventListener('keydown', onKeydown)
  if (drawer.value) activeDrawers.delete(drawer.value)
  syncPageState()
})
</script>

<template>
  <Teleport to="body" :disabled="!inBrowser">
    <div
      v-if="rendered"
      ref="drawer"
      class="docs-drawer"
      :class="`docs-drawer--${side}`"
      popover="manual"
      @click="onBackdropClick"
    >
      <div class="docs-drawer__backdrop" aria-hidden="true" />
      <div ref="scroller" class="docs-drawer__scroller" @scroll="onScroll">
        <section
          :id="side === 'left' ? 'docs-menu-drawer' : 'docs-toc-drawer'"
          ref="sheet"
          class="docs-drawer__sheet"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          tabindex="-1"
        >
          <h2 class="docs-drawer__title ignore-header">{{ title }}</h2>
          <slot />
        </section>
      </div>
    </div>
  </Teleport>
</template>
