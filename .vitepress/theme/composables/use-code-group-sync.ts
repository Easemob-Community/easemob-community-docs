import { onBeforeUnmount, onMounted } from 'vue'
import { codeGroupKey, pickSyncedIndex } from '../../support/code-group.mjs'

/**
 * 同一页内，label 集合相同的代码组共享一次选择。
 *
 * VitePress 没有提供代码组 API：选中态由 window 上的 click 监听维护，`checked`
 * 赋值本身不会切换内容块。因此同步时对目标 radio 调用 `click()`，复用官方逻辑；
 * 再用 syncing 标记挡住 click 引发的第二层 change 事件，避免循环。
 */
function readLabels(group: HTMLElement): string[] {
  return Array.from(group.querySelectorAll<HTMLLabelElement>('.tabs label'))
    .map(label => label.dataset.title ?? label.textContent?.trim() ?? '')
}

function readRadios(group: HTMLElement): HTMLInputElement[] {
  return Array.from(group.querySelectorAll<HTMLInputElement>('.tabs input[type="radio"]'))
}

export function useCodeGroupSync() {
  if (typeof window === 'undefined')
    return

  let syncing = false

  function onChange(event: Event) {
    if (syncing)
      return

    const input = event.target as HTMLInputElement | null
    if (!input || input.tagName !== 'INPUT' || input.type !== 'radio')
      return

    const group = input.closest<HTMLElement>('.vp-code-group')
    if (!group)
      return

    const labels = readLabels(group)
    const index = readRadios(group).indexOf(input)
    if (index < 0 || !labels[index])
      return

    const key = codeGroupKey(labels)

    syncing = true
    try {
      document.querySelectorAll<HTMLElement>('.vp-code-group').forEach((other) => {
        if (other === group)
          return

        const otherLabels = readLabels(other)
        if (!otherLabels.length || codeGroupKey(otherLabels) !== key)
          return

        const otherIndex = pickSyncedIndex(otherLabels, labels[index])
        if (otherIndex < 0)
          return

        const target = readRadios(other)[otherIndex]
        if (target && !target.checked)
          target.click()
      })
    }
    finally {
      syncing = false
    }
  }

  onMounted(() => {
    document.addEventListener('change', onChange)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('change', onChange)
  })
}
