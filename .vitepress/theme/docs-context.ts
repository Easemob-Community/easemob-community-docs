export type ProductKey = 'im' | 'uniapp' | 'solutions'

export interface ProductOption {
  key: ProductKey
  label: string
  link: string
}

export interface DocsSection {
  label: string
  link: string
}

export const productOptions: readonly ProductOption[] = [
  { key: 'im', label: '单群聊 UIKit', link: '/' },
  { key: 'uniapp', label: 'uniApp UIKit', link: '/uniapp/' },
  { key: 'solutions', label: '解决方案', link: '/solutions/' },
]

export function getProductKey(relativePath: string): ProductKey {
  if (relativePath.startsWith('uniapp/')) return 'uniapp'
  if (relativePath.startsWith('solutions/')) return 'solutions'
  return 'im'
}

export function getDocsSection(relativePath: string): DocsSection | undefined {
  if (relativePath.startsWith('components/'))
    return { label: '组件', link: '/components/button' }
  if (relativePath.startsWith('guide/'))
    return { label: '指南', link: '/guide/quickstart' }
  if (relativePath.startsWith('solutions/customer-service/'))
    return { label: '智能客服', link: '/solutions/customer-service/' }
  if (relativePath.startsWith('solutions/merchant-multi-role/'))
    return { label: '商家多角色会话', link: '/solutions/merchant-multi-role/' }

  if (!relativePath.startsWith('uniapp/guide/')) return undefined

  const page = relativePath.slice('uniapp/guide/'.length)
  if (/^(quickstart|concepts)\.md$/.test(page))
    return { label: '开始', link: '/uniapp/guide/quickstart' }
  if (page.startsWith('pages-'))
    return { label: '页面指南', link: '/uniapp/guide/pages-conversation' }
  if (page.startsWith('components'))
    return { label: '组件参考', link: '/uniapp/guide/components' }
  if (/^(api-|config\.|messaging\.)/.test(page))
    return { label: 'API 与配置', link: '/uniapp/guide/api-kit' }
  if (/^(theme-i18n|design-tokens|styling|platform|faq)\.md$/.test(page))
    return { label: '设计与运行', link: '/uniapp/guide/theme-i18n' }
  if (/^(multi-scenario|ai-stream|weapp-sdk-subpackage|on-demand|harmony-realdevice-run)\.md$/.test(page))
    return { label: '进阶接入', link: '/uniapp/guide/multi-scenario' }
  if (/^(demo|changelog)\.md$/.test(page))
    return { label: '示例与版本', link: '/uniapp/guide/demo' }
}
