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
import DemoBlock from './DemoBlock.vue'
import Layout from './Layout.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }) {
    app.use(createPinia())
    app.use(UIKit)

    // 百度统计 SPA 路由切换手动上报 pageview：hm.js 只自动统计首次加载，
    // 文档站客户端路由切换不产生新 pageview，需显式 _hmt.push；
    // dev 下未注入 hm.js，_hmt 为 undefined，可选链天然静默跳过
    router.onAfterRouteChanged = (to) => {
      // SSR 构建期 render 也会触发路由跳转，Node 环境无 window，直接跳过
      if (typeof window === 'undefined')
        return
      window._hmt?.push(['_trackPageview', to])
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
  },
} satisfies Theme
