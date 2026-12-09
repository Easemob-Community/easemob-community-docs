import type { Theme } from 'vitepress'
// theme-without-fonts：移除默认 Inter，字体栈由 style.css 自定义（antfu vitepress skill 规范）
import DefaultTheme from 'vitepress/theme-without-fonts'
import { createPinia } from 'pinia'
import UIKit from '@easemob-community/uikit-im'
import IconGallery from '../components/IconGallery.vue'
import ChangelogTabs from '../components/ChangelogTabs.vue'
import DocsImage from '../components/DocsImage.vue'
import UniAppPlatformTabs from '../components/UniAppPlatformTabs.vue'
import DocsConfigPanel from '../components/DocsConfigPanel.vue'
import DocsApiIndex from './components/DocsApiIndex.vue'
import CommunityPortal from './components/community/CommunityPortal.vue'
import CommunityDetail from './components/community/CommunityDetail.vue'
import DemoBlock from './DemoBlock.vue'
import SourceDownload from './components/SourceDownload.vue'
import Layout from './Layout.vue'
import { locationPageKey, servedPageKey, htmlFallbackPath } from '../support/page-key.mjs'
import { removeStaleMermaidNodes } from '../support/mermaid-cleanup.mjs'
import { HASH_FLASH_CLASS, HASH_FLASH_DURATION, hashTargetId, shouldFlashHash } from '../support/hash-highlight.mjs'
import './style.css'

// 跨页锚点落点提示：Vue 在微任务里完成 DOM 更新，下一帧再给标题加闪烁 class，
// 与 VitePress 自身的滚动 rAF 同帧完成，不给导航增加等待。
// 重复触发时先摘掉 class 并强制重排，让动画可以重放。
function flashHashTarget(href: string) {
  const id = hashTargetId(href)
  if (!id)
    return
  requestAnimationFrame(() => {
    const target = document.getElementById(id)
    if (!target)
      return
    target.classList.remove(HASH_FLASH_CLASS)
    void (target as HTMLElement).offsetWidth
    target.classList.add(HASH_FLASH_CLASS)
    window.setTimeout(() => target.classList.remove(HASH_FLASH_CLASS), HASH_FLASH_DURATION)
  })
}

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }) {
    app.use(createPinia())
    app.use(UIKit)

    // CDN 目录回退兜底：静态托管把 /xxx/ 错误回退成首页 HTML 时，SSR DOM 与
    // location 目标页不一致，Vue hydration 会渲染出空白正文。VitePress 首屏在
    // router.go() 完成后才 mount，这里在首次 go 返回后、mount 之前对比「HTML
    // 预载的本页 chunk」与 location 推导的页面 key；不一致则重定向到显式的
    // .html 地址（OSS 对该路径有正确产物），VitePress 加载数据后会把地址栏
    // 还原为目录形式。不重定向 .html 自身的错配，避免产物缺失时死循环。
    let isInitialGo = true
    const go = router.go
    router.go = async (href?: string) => {
      const result = await go(href)
      if (!isInitialGo)
        return result
      isInitialGo = false
      if (typeof window === 'undefined')
        return result
      const served = servedPageKey(document)
      const { pathname, search, hash } = window.location
      const target = served && served !== locationPageKey(pathname)
        ? htmlFallbackPath(pathname)
        : null
      if (target)
        window.location.replace(target + search + hash)
      return result
    }

    // 百度统计 SPA 路由切换手动上报 pageview：hm.js 只自动统计首次加载，
    // 文档站客户端路由切换不产生新 pageview，需显式 _hmt.push；
    // dev 下未注入 hm.js，_hmt 为 undefined，可选链天然静默跳过
    let previousPath = router.route.path
    router.onAfterRouteChanged = (to) => {
      // SSR 构建期 render 也会触发路由跳转，Node 环境无 window，直接跳过
      if (typeof window === 'undefined')
        return
      // Mermaid 解析失败会留下 body 末尾的 #dmermaid-* 错误图，SPA 切页不会清理。
      removeStaleMermaidNodes(document)
      window._hmt?.push(['_trackPageview', to])

      // 更新日志等跨页链接带 #锚点 时，目标标题闪烁一次，明确“跳到这里”
      const nextPath = router.route.path
      if (shouldFlashHash(previousPath, nextPath, to))
        flashHashTarget(to)
      previousPath = nextPath
    }

    // 文档 demo 容器（对应 markdown 中的 <demo src="..." />），
    // DemoBlock 内部用 ClientOnly 包裹，避免 SSR 预渲染时访问浏览器 API
    app.component('demo', DemoBlock)
    // 图标画廊，展示 UIKit 当前内置的全部 SVG 图标
    app.component('IconGallery', IconGallery)
    // 更新日志三 tab 切换（uikit-im / core / chatroom）
    app.component('ChangelogTabs', ChangelogTabs)
    app.component('DocsImage', DocsImage)
    app.component('UniAppPlatformTabs', UniAppPlatformTabs)
    // 声明式配置面板：demo 内以 items 声明 + model 对象驱动开关，
    // 复刻 demo 应用设置面板交互（按钮组 / 复选框 / 数字输入 + 问号说明）
    app.component('DocsConfigPanel', DocsConfigPanel)
    app.component('DocsApiIndex', DocsApiIndex)
    // 社区精选门户页（community.md）：热门文章 / 视频教程 / 开源项目，构建期同步静态数据
    app.component('CommunityPortal', CommunityPortal)
    // 社区内容详情容器页（community/<type>/<id>.md）：站内渲染文章/视频/项目详情
    app.component('CommunityDetail', CommunityDetail)
    // 获取源码按钮组（source.md）：GitHub / Gitee / clone 命令，带百度埋点属性
    app.component('SourceDownload', SourceDownload)
  },
} satisfies Theme
