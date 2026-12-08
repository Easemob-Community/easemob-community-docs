export type ProductHomeKey = 'vue' | 'uniapp' | 'callkit'

export interface ProductHomeCopy {
  /** hero 徽标文案 */
  badge: string
  /** hero 底部的能力 / 平台信号 */
  signals: readonly string[]
  /** hero 安装命令，支持一键复制 */
  installCommand: string
  /** 与 frontmatter.features 顺序一一对应的线性图标 */
  featureIcons: readonly string[]
  /** 能力区标题文案 */
  capabilities: {
    eyebrow: string
    title: string
    description: string
  }
  /** 文档正文区的小节标签 */
  docsEyebrow: string
  /** 页尾行动号召，与社区首页底部的 CTA 面板同构 */
  cta: {
    eyebrow: string
    title: string
    description: string
    primary: { text: string, link: string }
    secondary: { text: string, link: string }
  }
}

// 两个产品首页共用社区首页的版式与视觉语言，这里只维护各产品自己的文案。
export const productHomeCopy: Record<ProductHomeKey, ProductHomeCopy> = {
  vue: {
    badge: 'Vue 3 · TypeScript · 即时通讯 UI 组件库',
    signals: ['Vue 3', 'TypeScript', '主题定制', '暗色模式'],
    installCommand: 'pnpm add @easemob-community/uikit-im @easemob-community/uikit-sdk-websdk5 pinia vue',
    featureIcons: ['component', 'palette', 'mobile', 'code', 'message', 'moon'],
    capabilities: {
      eyebrow: 'Component capabilities',
      title: '从原子组件到业务容器',
      description: '30+ 组件页覆盖基础、反馈、数据展示与业务容器；会话、聊天、通讯录、群组开箱即用，再按品牌与业务边界逐层接管。',
    },
    docsEyebrow: 'Documentation',
    cta: {
      eyebrow: 'Ready to build',
      title: '现在就把 UIKit 接进你的 Vue 3 项目',
      description: '从安装依赖到第一条消息只需几分钟。原子组件、业务容器与主题能力都已经准备好，按你的产品边界逐层接管即可。',
      primary: { text: '开始接入', link: '/guide/quickstart' },
      secondary: { text: 'GitHub 仓库', link: 'https://github.com/Easemob-Community/easemob-uikit-vue' },
    },
  },
  uniapp: {
    badge: 'uni-app x · 蒸汽模式 · 五端统一',
    signals: ['Android', 'iOS', '鸿蒙', 'H5', '微信小程序'],
    installCommand: 'npm install easemob-websdk@5.2.1',
    featureIcons: ['mobile', 'message', 'layers', 'sparkles'],
    capabilities: {
      eyebrow: 'Multi-platform UI kit',
      title: '一套组件，覆盖五个平台',
      description: '从会话、单聊、群聊到通讯录与群管理，同一套 em-* 组件在 Android、iOS、鸿蒙、H5 与微信小程序上运行，平台差异由组件内部消化。',
    },
    docsEyebrow: 'Documentation',
    cta: {
      eyebrow: 'Run on every platform',
      title: '在 uni-app x 工程里跑起来',
      description: '从空工程到收发消息，从会话列表到群管理，按页面指南逐层接入 Android、iOS、鸿蒙、H5 与微信小程序。',
      primary: { text: '开始接入', link: '/uniapp/guide/quickstart' },
      secondary: { text: 'GitHub 仓库', link: 'https://github.com/Easemob-Community/easemob-uikit-uniapp' },
    },
  },
  callkit: {
    badge: 'IM SDK 5 · 声网 RTC · Web 与 App 跨端互通',
    signals: ['Vue 3 Web', 'uni-app x (Vapor)', 'uni-app (.nvue)', '1v1 / 群通话'],
    installCommand: 'pnpm add @easemob-community/callkit-vue3-v5 easemob-websdk agora-rtc-sdk-ng',
    featureIcons: ['video', 'component', 'mobile', 'code', 'layers', 'sparkles'],
    capabilities: {
      eyebrow: 'Component & plugin capabilities',
      title: '从信令状态机到跨端通话容器',
      description: '10+ 通话组件与舞台视图覆盖单聊、群聊、振铃通知与设备控制；Web 悬浮窗与 App 原生舞台开箱即用，支持按业务边界接管连接与资料源。',
    },
    docsEyebrow: 'Documentation',
    cta: {
      eyebrow: 'Ready to build',
      title: '现在就把 CallKit 接进你的应用',
      description: '从安装依赖或插件市场导入到跑通第一通音视频只需几分钟。单聊、群聊与 AI 接入技能都已经准备好。',
      primary: { text: '开始接入', link: '/callkit/guide/quickstart' },
      secondary: { text: 'GitHub 仓库', link: 'https://github.com/Easemob-Community/easemob-uikit-callkit' },
    },
  },
}
