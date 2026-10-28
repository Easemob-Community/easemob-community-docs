import { ref } from 'vue'

const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1']

export function useCheckUpdates(options = {}) {
  const intervalMinutes = options.interval ?? 1
  const checkUrl = options.url ?? import.meta.env.BASE_URL

  const hasUpdate = ref(false)
  const lastVersionTag = ref(null)
  const currentVersionTag = ref(null)

  let timer = null
  let isChecking = false

  async function getVersionTag() {
    if (LOCAL_HOSTNAMES.includes(location.hostname)) return null
    try {
      const response = await fetch(checkUrl, {
        cache: 'no-cache',
        method: 'GET',
        redirect: 'manual',
      })
      if (response.ok === false) return null
      return response.headers.get('etag') || response.headers.get('last-modified')
    } catch {
      return null
    }
  }

  async function checkForUpdates() {
    if (isChecking || hasUpdate.value) return
    isChecking = true
    try {
      const versionTag = await getVersionTag()
      if (!versionTag) return
      if (!lastVersionTag.value) {
        lastVersionTag.value = versionTag
        return
      }
      if (lastVersionTag.value !== versionTag) {
        stopPolling()
        currentVersionTag.value = versionTag
        hasUpdate.value = true
      }
    } finally {
      isChecking = false
    }
  }

  function clearTimer() {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  }

  function stopPolling() {
    clearTimer()
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      clearTimer()
      return
    }
    void checkForUpdates()
    if (timer === null && intervalMinutes > 0 && !hasUpdate.value)
      timer = setInterval(() => void checkForUpdates(), intervalMinutes * 60 * 1000)
  }

  function startPolling() {
    if (intervalMinutes <= 0) return
    stopPolling()
    void checkForUpdates()
    timer = setInterval(() => void checkForUpdates(), intervalMinutes * 60 * 1000)
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }

  function confirmUpdate() {
    lastVersionTag.value = currentVersionTag.value
    location.reload()
  }

  return { hasUpdate, checkForUpdates, startPolling, stopPolling, confirmUpdate }
}
