<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { AnimatePresence, motion, useReducedMotion } from 'motion-v'
import AppIcon from '../AppIcon.vue'
import { homeCodeExamples, type CodeExample } from './home-code-examples'
import { copyText } from './copy-text'

const props = withDefaults(defineProps<{
  folder?: string
  examples?: readonly CodeExample[]
  ariaLabel?: string
}>(), {
  folder: 'vue3-uikit',
  examples: () => homeCodeExamples,
  ariaLabel: 'Vue UIKit 代码工作台',
})

const shouldReduceMotion = useReducedMotion()
const examples = computed(() => props.examples)
const files = computed(() => examples.value.map(example => example.files[0]))
const activeIndex = ref(0)
const copyStatus = ref('')
const activeExample = computed(() => examples.value[activeIndex.value])
const activeFile = computed(() => activeExample.value.files[0])

function selectExample(index: number, focus = false) {
  activeIndex.value = (index + examples.value.length) % examples.value.length
  copyStatus.value = ''
  if (focus) {
    nextTick(() => document.getElementById(`home-code-tab-${activeExample.value.id}`)?.focus())
  }
}

function selectFile(fileId: string) {
  const index = examples.value.findIndex(example => example.files.some(file => file.id === fileId))
  if (index >= 0) selectExample(index)
}

function onTabKeydown(event: KeyboardEvent, index: number) {
  let nextIndex: number | undefined
  if (event.key === 'ArrowRight') nextIndex = index + 1
  if (event.key === 'ArrowLeft') nextIndex = index - 1
  if (event.key === 'Home') nextIndex = 0
  if (event.key === 'End') nextIndex = examples.value.length - 1
  if (nextIndex === undefined) return
  event.preventDefault()
  selectExample(nextIndex, true)
}

async function copyActiveFile() {
  const source = activeFile.value.lines
    .map(line => line.map(token => token.text).join(''))
    .join('\n')
  copyStatus.value = await copyText(source) ? '代码已复制' : '复制失败，请手动选择代码'
}
</script>

<template>
  <section class="home-code" :aria-label="ariaLabel">
    <div class="home-code__tabs" role="tablist" aria-label="代码示例">
      <button
        v-for="(example, index) in examples"
        :id="`home-code-tab-${example.id}`"
        :key="example.id"
        class="home-code__tab"
        :class="{ 'is-active': activeIndex === index }"
        type="button"
        role="tab"
        :aria-selected="activeIndex === index"
        aria-controls="home-code-panel"
        :tabindex="activeIndex === index ? 0 : -1"
        @click="selectExample(index)"
        @keydown="onTabKeydown($event, index)"
      >
        <AppIcon :name="example.icon" />
        <span>{{ example.label }}</span>
      </button>
    </div>

    <div class="home-code__workspace">
      <div class="home-code__sidebar">
        <div class="home-code__folder">
          <AppIcon name="folder" />
          <span>{{ folder }}</span>
        </div>
        <ul aria-label="示例文件">
          <li v-for="file in files" :key="file.id">
            <button
              class="home-code__file"
              :class="{ 'is-active': activeFile.id === file.id }"
              type="button"
              :aria-pressed="activeFile.id === file.id"
              :aria-label="`查看 ${file.path}`"
              @click="selectFile(file.id)"
            >
              <AppIcon :name="file.language === 'bash' ? 'terminal' : 'file'" />
              <span>{{ file.name }}</span>
            </button>
          </li>
        </ul>
      </div>

      <div class="home-code__main">
        <div class="home-code__filebar">
          <div class="home-code__path">
            <AppIcon name="file" />
            <span>{{ activeFile.path }}</span>
          </div>
          <button class="home-code__copy" type="button" @click="copyActiveFile">
            <AppIcon name="copy" />
            <span>复制代码</span>
          </button>
        </div>

        <AnimatePresence mode="wait" :initial="false">
          <motion.div
            id="home-code-panel"
            :key="activeExample.id"
            class="home-code__panel"
            role="tabpanel"
            :aria-labelledby="`home-code-tab-${activeExample.id}`"
            :initial="{ opacity: 0, y: shouldReduceMotion ? 0 : 6 }"
            :animate="{ opacity: 1, y: 0 }"
            :exit="{ opacity: 0, y: shouldReduceMotion ? 0 : -4 }"
            :transition="{ duration: 0.16 }"
          >
            <pre tabindex="0" aria-label="当前示例源码，可横向滚动"><code :class="`language-${activeFile.language}`"><span
              v-for="(line, lineIndex) in activeFile.lines"
              :key="lineIndex"
              class="home-code__line"
            ><span
                v-for="(token, tokenIndex) in line"
                :key="tokenIndex"
                :class="`home-code__token--${token.type}`"
              >{{ token.text }}</span>{{ '\n' }}</span></code></pre>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>

    <p class="home-code__status" :class="{ 'is-visible': copyStatus }" role="status" aria-live="polite">
      {{ copyStatus }}
    </p>
  </section>
</template>

<style scoped>
.home-code {
  --code-bg: hsl(220 29% 7%);
  --code-surface: hsl(220 24% 10%);
  --code-raised: hsl(220 20% 14%);
  --code-border: hsl(210 30% 80% / 0.13);
  --code-text: hsl(210 24% 90%);
  --code-muted: hsl(215 14% 62%);
  position: relative;
  min-inline-size: 0;
  border: 1px solid var(--code-border);
  border-radius: var(--doc-radius-xl);
  background: var(--code-bg);
  color: var(--code-text);
  color-scheme: dark;
  box-shadow: 0 32px 80px hsl(220 50% 4% / 0.34), 0 0 0 1px hsl(210 100% 80% / 0.025) inset;
  overflow: clip;
}

.home-code__tabs {
  display: flex;
  gap: var(--doc-space-1);
  padding: var(--doc-space-3);
  border-block-end: 1px solid var(--code-border);
  overflow-x: auto;
  scrollbar-width: thin;
}

.home-code__tab {
  display: inline-flex;
  flex: 1 0 auto;
  gap: var(--doc-space-2);
  align-items: center;
  justify-content: center;
  min-block-size: 40px;
  padding-inline: var(--doc-space-3);
  border: 0;
  border-radius: var(--doc-radius-md);
  background: transparent;
  color: var(--code-muted);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--doc-motion-fast) var(--doc-motion-ease-standard), background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.home-code__tab:hover,
.home-code__tab.is-active {
  background: var(--code-raised);
  color: var(--code-text);
}

.home-code__tab.is-active :deep(svg) {
  color: var(--vp-c-brand-1);
}

.home-code__workspace {
  display: grid;
  grid-template-columns: 156px minmax(0, 1fr);
  min-block-size: 380px;
}

.home-code__sidebar {
  min-inline-size: 0;
  padding: var(--doc-space-3) var(--doc-space-2);
  border-inline-end: 1px solid var(--code-border);
  background: var(--code-surface);
}

.home-code__folder {
  display: flex;
  gap: var(--doc-space-2);
  align-items: center;
  padding: var(--doc-space-2);
  color: var(--code-text);
  font-size: 0.8125rem;
  font-weight: 600;
}

.home-code__sidebar ul {
  display: grid;
  gap: var(--doc-space-1);
  margin: var(--doc-space-2) 0 0;
  padding: 0;
  list-style: none;
}

.home-code__file {
  display: flex;
  gap: var(--doc-space-2);
  align-items: center;
  inline-size: 100%;
  min-block-size: 36px;
  padding-inline: var(--doc-space-3);
  border: 0;
  border-radius: var(--doc-radius-md);
  background: transparent;
  color: var(--code-muted);
  font: inherit;
  font-size: 0.75rem;
  text-align: start;
  cursor: pointer;
  transition: color var(--doc-motion-fast) var(--doc-motion-ease-standard), background-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.home-code__file:hover,
.home-code__file.is-active {
  background: var(--code-raised);
  color: var(--code-text);
}

.home-code__main {
  display: flex;
  min-inline-size: 0;
  flex-direction: column;
}

.home-code__filebar {
  display: flex;
  gap: var(--doc-space-3);
  align-items: center;
  justify-content: space-between;
  min-block-size: 48px;
  padding-inline: var(--doc-space-4);
  border-block-end: 1px solid var(--code-border);
  background: var(--code-surface);
}

.home-code__path {
  display: flex;
  min-inline-size: 0;
  gap: var(--doc-space-2);
  align-items: center;
  color: var(--code-muted);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
}

.home-code__path span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.home-code__copy {
  display: inline-flex;
  flex: 0 0 auto;
  gap: var(--doc-space-2);
  align-items: center;
  min-block-size: 32px;
  padding-inline: var(--doc-space-2);
  border: 1px solid var(--code-border);
  border-radius: var(--doc-radius-sm);
  background: transparent;
  color: var(--code-muted);
  font: inherit;
  font-size: 0.75rem;
  cursor: pointer;
  transition: color var(--doc-motion-fast) var(--doc-motion-ease-standard), border-color var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.home-code__copy:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--code-text);
}

.home-code__panel {
  flex: 1;
  min-inline-size: 0;
}

.home-code__panel pre {
  block-size: 100%;
  margin: 0;
  padding: var(--doc-space-5);
  background: transparent;
  overflow-x: auto;
  color: var(--code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  line-height: 1.9;
  tab-size: 2;
}

.home-code__panel pre:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}

.home-code__panel code {
  font-family: inherit;
}

.home-code__line {
  display: block;
  min-inline-size: max-content;
}

.home-code__token--keyword,
.home-code__token--tag {
  color: hsl(340 85% 74%);
}

.home-code__token--string {
  color: hsl(35 88% 72%);
}

.home-code__token--comment {
  color: hsl(215 14% 52%);
}

.home-code__token--property {
  color: hsl(190 80% 72%);
}

.home-code__token--value {
  color: hsl(150 65% 70%);
}

.home-code__token--punctuation {
  color: var(--code-muted);
}

.home-code__status {
  position: absolute;
  inset-inline-end: var(--doc-space-4);
  inset-block-end: var(--doc-space-4);
  margin: 0;
  padding: var(--doc-space-2) var(--doc-space-3);
  border: 1px solid var(--code-border);
  border-radius: var(--doc-radius-md);
  background: var(--code-raised);
  color: var(--code-text);
  box-shadow: var(--doc-shadow-lg);
  font-size: 0.75rem;
  opacity: 0;
  pointer-events: none;
  transform: translateY(4px);
  transition: opacity var(--doc-motion-fast) var(--doc-motion-ease-standard), transform var(--doc-motion-fast) var(--doc-motion-ease-standard);
}

.home-code__status.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.home-code button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .home-code__workspace {
    grid-template-columns: minmax(0, 1fr);
    min-block-size: 420px;
  }

  .home-code__sidebar {
    display: flex;
    gap: var(--doc-space-2);
    align-items: center;
    padding: var(--doc-space-2);
    border-inline-end: 0;
    border-block-end: 1px solid var(--code-border);
    overflow-x: auto;
  }

  .home-code__folder {
    display: none;
  }

  .home-code__sidebar ul {
    display: flex;
    gap: var(--doc-space-2);
    margin: 0;
  }

  .home-code__file,
  .home-code__tab,
  .home-code__copy {
    min-block-size: 44px;
  }

  .home-code__file {
    inline-size: auto;
    white-space: nowrap;
  }

  .home-code__panel pre {
    padding: var(--doc-space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-code__tab,
  .home-code__file,
  .home-code__copy,
  .home-code__status {
    transition: none;
  }
}
</style>
