// uniApp UIKit 文档的站壳信息架构。
//
// 页面清单与「源分组」来自 ../easemob-uikit-uniapp/docs/docs.manifest.mjs 的 group 字段，
// 那份 manifest 是页面的唯一数据源；这里只负责把 9 个源分组收敛成与 Vue 文档同构的层级：
//
//   开始 / 功能指南 / AI 接入 Skills / 设计系统 / 平台适配 / 页面 / 组件 / API 与配置 / 更新日志
//
// 页面 / 组件 / API 单独成组，由顶部四个分类（指南 · 页面 · 组件 · API）分别取用；
// 指南分类一次展示 开始 / 功能指南 / AI 接入 Skills / 设计系统 / 平台适配 / 更新日志 六组，
// 更新日志因此与 Vue 文档一样常驻侧边栏，不再被埋进「示例与版本」。
//
// 源分组改名或新增分组时这里会直接抛错：宁可构建失败，也不能静默吞掉页面。

/** 站壳侧边栏的分组顺序；数组顺序同时决定「指南」分类下的阅读顺序。 */
export const uniappGuideGroupOrder = [
  '开始',
  '功能指南',
  'AI 接入 Skills',
  '设计系统',
  '平台适配',
  '页面',
  '组件',
  'API 与配置',
  '更新日志',
]

/** 源分组 → 站壳分组（整组迁移的默认目标）。 */
const sourceGroupTargets = {
  '开始': '开始',
  'AI 接入 Skills': 'AI 接入 Skills',
  '进阶接入': '功能指南',
  '设计与运行': '设计系统',
  '界面参考': '设计系统',
  '示例与版本': '功能指南',
  '页面指南': '页面',
  '组件参考': '组件',
  'API 与配置': 'API 与配置',
}

/** 单页覆盖：把个别页面从默认目标挪到更合适的组。 */
const pageTargets = {
  '/uniapp/guide/platform': '平台适配',
  '/uniapp/guide/platform-devices': '平台适配',
  '/uniapp/guide/faq': '平台适配',
  '/uniapp/guide/changelog': '更新日志',
}

/** 单页文案覆盖：组名已经叫「更新日志」，条目再说「更新日志」会重复。 */
const pageTextOverrides = {
  '/uniapp/guide/changelog': '查看更新日志',
}

function isGroup(value) {
  return value && typeof value === 'object' && typeof value.text === 'string'
}

/**
 * 把 uniApp manifest 派生出的 guide 侧边栏重塑为站壳分组。
 *
 * @param {ReadonlyArray<{ text: string, items?: ReadonlyArray<{ text: string, link?: string }> }>} sourceGroups
 * @returns {Array<{ text: string, items: Array<{ text: string, link?: string }> }>}
 */
export function buildUniappGuideSidebar(sourceGroups) {
  if (!Array.isArray(sourceGroups) || sourceGroups.length === 0)
    throw new Error('uniApp guide sidebar is empty: check ../easemob-uikit-uniapp/docs/docs.manifest.mjs')

  const buckets = new Map(uniappGuideGroupOrder.map(text => [text, []]))
  let sourceItemCount = 0

  for (const group of sourceGroups) {
    if (!isGroup(group))
      throw new Error('uniApp guide sidebar contains an invalid group')

    const fallback = sourceGroupTargets[group.text]
    if (!fallback) {
      throw new Error(
        `uniApp 文档分组「${group.text}」未登记站壳信息架构：请同步 .vitepress/support/uniapp-docs-ia.mjs 的 sourceGroupTargets`,
      )
    }

    for (const item of group.items ?? []) {
      sourceItemCount += 1
      const target = pageTargets[item.link] ?? fallback
      const bucket = buckets.get(target)
      if (!bucket)
        throw new Error(`uniApp 文档分组「${target}」不在 uniappGuideGroupOrder 中`)

      const text = pageTextOverrides[item.link]
      bucket.push(text && text !== item.text ? { ...item, text } : item)
    }
  }

  const sidebar = uniappGuideGroupOrder
    .filter(text => buckets.get(text).length > 0)
    .map(text => ({ text, items: buckets.get(text) }))

  const rebuiltItemCount = sidebar.reduce((count, group) => count + group.items.length, 0)
  if (rebuiltItemCount !== sourceItemCount) {
    throw new Error(
      `uniApp guide sidebar dropped pages while rebuilding: ${sourceItemCount} in, ${rebuiltItemCount} out`,
    )
  }

  return sidebar
}
