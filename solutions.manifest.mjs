// 解决方案内容清单：由本仓库（站壳）持有，内容源是 sibling 仓库
// ../easemob-customer-service 下的 easemob-customer-docs/（可用 CUSTOMER_SERVICE_ROOT 覆盖）。
// 与 uniapp manifest 同构：显式页面清单，entries / sidebar / nav / editLink 全部由 pages 派生；
// 新增解决方案或新页面时只改 pages。
const SOURCE_DIR = 'easemob-customer-docs'
const DEST_DIR = 'solutions/customer-service'
const REPO_URL = 'https://github.com/Easemob-Community/easemob-customer-service'

const pages = [
  { source: 'README.md', slug: 'index', text: '方案总览' },
  { source: '01-产品设计与业务流程.md', slug: 'product-design', text: '产品设计与业务流程' },
  { source: '02-服务端开发文档（Spring Boot）.md', slug: 'server', text: '服务端开发（Spring Boot）' },
  { source: '03-Web访客端开发文档（Vue3）.md', slug: 'web-visitor', text: 'Web 访客端开发（Vue3）' },
  { source: '04-管理控制台开发文档（Vue3）.md', slug: 'console', text: '管理控制台开发（Vue3）' },
  { source: '05-移动端开发文档（Flutter）.md', slug: 'mobile-flutter', text: '移动端开发（Flutter）' },
  { source: '06-接口与数据库设计.md', slug: 'api-database', text: '接口与数据库设计' },
  { source: '07-部署运维与测试.md', slug: 'deployment', text: '部署运维与测试' },
]

function pageLink(page) {
  return page.slug === 'index' ? `/${DEST_DIR}/` : `/${DEST_DIR}/${page.slug}`
}

export default {
  product: 'solutions',
  repoUrl: REPO_URL,
  // 源文件在 GitHub 上的编辑地址前缀，配合 entries 生成逐页 editLink
  editUrlBase: `${REPO_URL}/edit/main/`,
  entries: pages.map(page => ({
    from: `${SOURCE_DIR}/${page.source}`,
    to: `${DEST_DIR}/${page.slug}.md`,
  })),
  versionFiles: {},
  navItem: { text: '解决方案', link: `/${DEST_DIR}/`, activeMatch: '^/solutions/' },
  sidebar: [
    {
      text: '智能客服（客户全场景方案）',
      items: [
        ...pages.map(page => ({ text: page.text, link: pageLink(page) })),
        { text: 'GitHub 仓库 ↗', link: REPO_URL },
      ],
    },
  ],
}
