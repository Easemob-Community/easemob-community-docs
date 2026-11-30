<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = withDefaults(defineProps<{
  /** 源码标识，用于生成稳定的按钮 id / data-track，如 uniappx、uniappx-chat-only */
  source: string
  /** 首选（GitHub）源码地址 */
  repo: string
  /** 备用（Gitee 等）镜像地址 */
  mirror?: string
  mirrorLabel?: string
  /** 展示并支持一键复制的 clone 命令 */
  clone?: string
  /** DCloud 插件市场地址，HBuilderX 可一键导入 */
  market?: string
  marketLabel?: string
  /** 对应的运行文档 */
  docs?: string
  docsLabel?: string
  /** 用于无障碍标签，如 uni-app X UIKit */
  title?: string
}>(), {
  mirrorLabel: 'Gitee 镜像',
  marketLabel: '插件市场导入',
  docsLabel: '查看运行文档',
})

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function copyClone() {
  if (!props.clone)
    return

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(props.clone)
    }
    else {
      const textarea = document.createElement('textarea')
      textarea.value = props.clone
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
    }
    copied.value = true
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    copied.value = false
  }
}

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<template>
  <div class="source-download" :data-source="source">
    <div class="source-download__actions">
      <!-- 百度埋点：主按钮，id 为 source-<source>-btn，data-track 为 source-<source> -->
      <a
        :id="`source-${source}-btn`"
        :href="repo"
        class="source-download__btn source-download__btn--primary"
        :data-track="`source-${source}`"
        :aria-label="title ? `获取 ${title} 源码` : '获取源码'"
        target="_blank"
        rel="noopener noreferrer"
      >获取源码</a>
      <a
        v-if="mirror"
        :href="mirror"
        class="source-download__btn source-download__btn--secondary"
        :data-track="`source-${source}-mirror`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ mirrorLabel }}</a>
      <a
        v-if="market"
        :id="`source-${source}-market`"
        :href="market"
        class="source-download__btn source-download__btn--secondary"
        :data-track="`source-${source}-market`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ marketLabel }}</a>
      <a
        v-if="docs"
        :href="docs"
        class="source-download__btn source-download__btn--text"
        :data-track="`source-${source}-docs`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ docsLabel }}</a>
    </div>
    <div v-if="clone" class="source-download__clone">
      <code class="source-download__cmd">{{ clone }}</code>
      <button
        type="button"
        class="source-download__copy"
        :data-track="`source-${source}-copy`"
        @click="copyClone"
      >{{ copied ? '已复制' : '复制命令' }}</button>
    </div>
  </div>
</template>

<style scoped>
.source-download {
  margin: 16px 0 24px;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.source-download__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.source-download__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  padding: 8px 16px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  transition: background-color var(--doc-motion-fast), border-color var(--doc-motion-fast), color var(--doc-motion-fast);
}

.source-download__btn--primary {
  background: var(--vp-c-brand-1);
  color: #fff;
}

.source-download__btn--primary:hover {
  background: var(--vp-c-brand-2);
}

.source-download__btn--secondary {
  border-color: var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
}

.source-download__btn--secondary:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.source-download__btn--text {
  padding-inline: 4px;
  color: var(--vp-c-brand-1);
}

.source-download__btn--text:hover {
  color: var(--vp-c-brand-2);
}

.source-download__btn:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.source-download__clone {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 8px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
}

.source-download__cmd {
  flex: 1;
  overflow-x: auto;
  padding: 0;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  white-space: nowrap;
}

.source-download__copy {
  flex: none;
  min-height: 30px;
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
  cursor: pointer;
  transition: border-color var(--doc-motion-fast), color var(--doc-motion-fast);
}

.source-download__copy:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

@media (max-width: 640px) {
  .source-download__actions {
    align-items: stretch;
  }

  .source-download__btn {
    flex: 1 1 auto;
  }
}
</style>
