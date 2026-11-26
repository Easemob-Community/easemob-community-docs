/**
 * 平台注册表：本期只有 Android / HarmonyOS 两个平台，但所有 UI 与校验都只依赖
 * 这里的 key 顺序和标签，新增平台时只改本文件（并补对应 slot）。
 *
 * 约定：
 * - key 是全站唯一标识，出现在 DOM id、查询参数与 localStorage 中，永不复用；
 * - label 只用于展示，允许随文案调整；
 * - 别名只解决历史写法（harmonyos/ohos），不引入同义平台的第二种 key。
 */
export const PLATFORM_STORAGE_KEY = 'easemob:platform:v1'
export const PLATFORM_EVENT = 'easemob:platform-change'
export const PLATFORM_QUERY_KEY = 'platform'

export const PLATFORMS = Object.freeze([
  Object.freeze({ key: 'android', label: 'Android' }),
  Object.freeze({ key: 'harmony', label: 'HarmonyOS' }),
])

export const PLATFORM_KEYS = Object.freeze(PLATFORMS.map(item => item.key))

const PLATFORM_ALIASES = Object.freeze({
  harmonyos: 'harmony',
  ohos: 'harmony',
})

export function normalizePlatform(value) {
  if (typeof value !== 'string')
    return undefined

  const candidate = value.trim().toLowerCase()
  if (!candidate)
    return undefined

  const key = PLATFORM_ALIASES[candidate] ?? candidate
  return PLATFORM_KEYS.includes(key) ? key : undefined
}

export function isPlatformKey(value) {
  return typeof value === 'string' && PLATFORM_KEYS.includes(value)
}

export function getPlatformLabel(key) {
  return PLATFORMS.find(item => item.key === key)?.label
}
