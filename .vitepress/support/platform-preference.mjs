import {
  PLATFORM_QUERY_KEY,
  PLATFORM_STORAGE_KEY,
  normalizePlatform,
} from './platforms.mjs'

/**
 * 平台偏好的纯函数层：不读 window / document / localStorage，所有外部状态
 * 以参数注入，便于在 Node 测试中覆盖优先级与异常分支。
 */

function normalizeList(values) {
  if (!Array.isArray(values))
    return []

  const list = []
  for (const value of values) {
    const key = normalizePlatform(value)
    if (key && !list.includes(key))
      list.push(key)
  }
  return list
}

/**
 * 选择本页生效的平台。
 * 优先级：URL（requested）> 历史偏好（stored）> 本页默认（fallback）> 可用平台首个。
 * 任何层级都必须落在 available 内，否则继续回退，保证不会渲染出空面板。
 */
export function resolvePlatform({ available, requested, stored, fallback } = {}) {
  const list = normalizeList(available)
  if (list.length === 0)
    return undefined

  for (const candidate of [requested, stored, fallback]) {
    const key = normalizePlatform(candidate)
    if (key && list.includes(key))
      return key
  }

  return list[0]
}

export function readStoredPlatform(storage) {
  if (!storage)
    return undefined

  try {
    const raw = storage.getItem(PLATFORM_STORAGE_KEY)
    return normalizePlatform(raw)
  }
  catch {
    return undefined
  }
}

export function writeStoredPlatform(storage, platform) {
  const key = normalizePlatform(platform)
  if (!key || !storage)
    return false

  try {
    storage.setItem(PLATFORM_STORAGE_KEY, key)
    return true
  }
  catch {
    return false
  }
}

/** 入参是 location.search（可省略前导 ?），只关心 platform 参数。 */
export function readPlatformQuery(search, available) {
  if (typeof search !== 'string' || !search)
    return undefined

  let params
  try {
    params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  }
  catch {
    return undefined
  }

  const key = normalizePlatform(params.get(PLATFORM_QUERY_KEY))
  if (!key)
    return undefined

  if (available === undefined)
    return key

  const list = normalizeList(available)
  return list.includes(key) ? key : undefined
}

/**
 * 生成只改 platform 参数的地址；保留 path、其它查询参数与 hash。
 * available 省略表示不限制；传入数组时，平台不在其中会删除该参数。
 */
export function buildPlatformHref(href, platform, available) {
  const url = new URL(href, 'http://docs.local')
  const key = normalizePlatform(platform)
  const list = available === undefined ? null : normalizeList(available)
  const allowed = Boolean(key) && (list === null || list.includes(key))

  if (allowed)
    url.searchParams.set(PLATFORM_QUERY_KEY, key)
  else
    url.searchParams.delete(PLATFORM_QUERY_KEY)

  return `${url.pathname}${url.search}${url.hash}`
}
