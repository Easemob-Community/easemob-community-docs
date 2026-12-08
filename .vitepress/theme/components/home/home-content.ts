export const installCommand = 'pnpm add @easemob-community/uikit-im @easemob-community/uikit-sdk-websdk5 pinia vue'

export interface EcosystemCard {
  title: string
  description: string
  link: string
  linkText: string
  icon: string
  tone: string
  platforms?: string[]
}

export const ecosystemCards: readonly EcosystemCard[] = [
  {
    title: '解决方案',
    description: '从智能客服到多角色业务会话，把场景分析、架构设计、接入路径与部署说明串成完整实现。',
    link: '/solutions/',
    linkText: '查看业务方案',
    icon: 'layers',
    tone: 'solutions',
  },
  {
    title: 'Vue UIKit',
    description: '基于 Vue 3 与 TypeScript 的即时通讯组件库，覆盖原子组件、业务容器、主题定制和 H5。',
    link: '/vue/',
    linkText: '进入 Vue 文档',
    icon: 'component',
    tone: 'vue',
  },
  {
    title: 'uniApp UIKit',
    description: '基于 uni-app x 蒸汽模式，一套组件覆盖五端，并处理平台能力、软键盘与安全区差异。',
    link: '/uniapp/',
    linkText: '查看多端能力',
    icon: 'mobile',
    tone: 'uniapp',
    platforms: ['Android', 'iOS', '鸿蒙', 'H5', '微信小程序'],
  },
  {
    title: '音视频 CallKit',
    description: '共享统一信令核心，提供 Vue 3 Web 组件库与 uni-app x / uni-app 原生通话插件，跨端实时互通。',
    link: '/callkit/',
    linkText: '查看音视频文档',
    icon: 'video',
    tone: 'callkit',
    platforms: ['Vue 3 Web', 'uni-app x', 'uni-app', 'Android', 'iOS'],
  },
  {
    title: '社区代码生态',
    description: '在真实仓库中发现社区维护的 IM 插件、扩展能力和示例项目，复用已经落地的集成经验。',
    link: 'https://github.com/Easemob-Community',
    linkText: '访问社区 GitHub',
    icon: 'github',
    tone: 'community',
  },
]

export const journeySteps = [
  {
    number: '01',
    title: '选择业务场景',
    description: '先确认会话角色、业务流程与部署边界，从真实方案中选择最接近的实现路径。',
    link: '/solutions/',
    linkText: '浏览解决方案',
    icon: 'layers',
  },
  {
    number: '02',
    title: '接入组件与 SDK',
    description: '按快速开始完成依赖安装、全局注册和组件接入，在现有 Vue 3 工程中运行起来。',
    link: '/guide/quickstart',
    linkText: '打开快速开始',
    icon: 'package',
  },
  {
    number: '03',
    title: '按平台落地',
    description: '核对各端运行要求、平台差异与兼容边界，再进入页面、组件和 API 的深入配置。',
    link: '/uniapp/guide/platform',
    linkText: '查看平台差异',
    icon: 'rocket',
  },
] as const

export const solutions = [
  {
    title: '智能客服',
    eyebrow: 'AI + 人工协同',
    description: '覆盖访客接入、AI 应答、转人工、坐席工作台和部署运维的一体化客服场景。',
    link: '/solutions/customer-service/',
    linkText: '查看智能客服方案',
    visual: 'customer-service',
  },
  {
    title: '商家多角色会话',
    eyebrow: '销售 / 客服 / 售后',
    description: '通过独立私有群隔离买家与业务角色的会话，由商家接待账号统一接收消息。',
    link: '/solutions/merchant-multi-role/',
    linkText: '查看多角色方案',
    visual: 'merchant',
    image: '/solutions/merchant-multi-role/role-conversation-overview.png',
  },
] as const
