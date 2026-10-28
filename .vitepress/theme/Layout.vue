<script setup lang="ts">
/**
 * 站点全局 Layout：接管 VitePress 默认布局并注入：
 * 1. 暗色切换圆形扩散动效，尊重 prefers-reduced-motion
 * 2. 首页 hero 版本徽章（#home-hero-info-after 插槽），按产品文档上下文显示对应版本
 * 3. 桌面顶部与移动菜单中的自定义产品下拉
 * 4. 文档页产品 / 分区 / 当前页面包屑
 * 5. 入口 HTML 指纹变化后的新版本刷新提示
 */
import { computed, nextTick, provide, watch } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import UiKitDocsSwitcher from './components/UiKitDocsSwitcher.vue'
import DocsBreadcrumb from './components/DocsBreadcrumb.vue'
import CheckUpdates from './components/CheckUpdates.vue'

const { Layout } = DefaultTheme
const { isDark, page } = useData()
// injected by vite define as import.meta.env keys, see vite.config.ts
const version = import.meta.env.EASEMOB_UIKIT_VERSION
const chatroomVersion = import.meta.env.EASEMOB_UIKIT_CHATROOM_VERSION
const uniappVersion = import.meta.env.EASEMOB_UIKIT_UNIAPP_VERSION

/**
 * 暗色联动：文档站切暗色时，同步设置 data-uikit-theme，让 demo 中未挂 Provider 的 UIKit 组件
 * （button / icon / badge 等展示型组件）跟随站点暗色。挂 Provider 的容器 demo 由其自身 theme.mode 管理。
 * SSR 阶段无 document，守卫返回；客户端 hydration 后 immediate 触发写入。
 */
watch(
  isDark,
  (dark) => {
    if (typeof document === 'undefined')
      return
    document.documentElement.setAttribute('data-uikit-theme', dark ? 'dark' : 'light')
  },
  { immediate: true },
)

const heroVersionText = computed(() => {
  if (page.value.relativePath.startsWith('uniapp/'))
    return `uniApp UIKit v${uniappVersion}`
  if (page.value.relativePath.startsWith('chatroom/'))
    return chatroomVersion ? `聊天室 UIKit v${chatroomVersion}` : '聊天室 UIKit'
  return `v${version}`
})

/**
 * 接管暗色切换：以点击位置为圆心做圆形扩散过渡。
 * 不支持 startViewTransition 的浏览器直接切换（降级）。
 */
provide('toggle-appearance', async ({ clientX: x, clientY: y }: { clientX: number, clientY: number }) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    isDark.value = !isDark.value
    return
  }

  const clipPath = [
    `circle(0px at ${x}px ${y}px)`,
    `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`,
  ]

  await document.startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()
  }).ready

  document.documentElement.animate(
    { clipPath: isDark.value ? clipPath.reverse() : clipPath },
    {
      duration: 320,
      easing: 'ease-in',
      pseudoElement: `::view-transition-${isDark.value ? 'old' : 'new'}(root)`,
    },
  )
})
</script>

<template>
  <Layout>
    <template #nav-bar-content-before>
      <UiKitDocsSwitcher />
    </template>

    <template #nav-screen-content-before>
      <UiKitDocsSwitcher />
    </template>

    <template #doc-before>
      <DocsBreadcrumb />
    </template>

    <!-- home hero: version badge after tagline (before actions)，不覆盖默认 name/text/tagline -->
    <template #home-hero-info-after>
      <p class="uikit-hero-version">
        <span class="doc-badge">{{ heroVersionText }}</span>
      </p>
    </template>

    <template #layout-bottom>
      <CheckUpdates />
    </template>
  </Layout>
</template>

<style scoped>
.uikit-hero-version {
  margin: 14px 0 0;
  text-align: center;
}
</style>
