// 解决方案内容清单：由本仓库（站壳）持有。智能客服正文来自 sibling 仓库
// ../easemob-customer-service（可用 CUSTOMER_SERVICE_ROOT 覆盖），其他方案可放在本仓库。
// 新增页面时显式登记 entries / sidebar；本地页面使用 local: true，并指定自己的 editUrlBase。
const SOURCE_DIR = 'easemob-customer-docs'
const DEST_DIR = 'solutions/customer-service'
const REPO_URL = 'https://github.com/Easemob-Community/easemob-customer-service'
const PORTAL_EDIT_URL_BASE = 'https://github.com/Easemob-Community/easemob-community-docs/edit/main/'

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

const localEntries = [
  {
    from: 'solutions/index.md',
    to: 'solutions/index.md',
    local: true,
    editUrlBase: PORTAL_EDIT_URL_BASE,
  },
  {
    from: 'solutions/merchant-multi-role/index.md',
    to: 'solutions/merchant-multi-role/index.md',
    local: true,
    editUrlBase: PORTAL_EDIT_URL_BASE,
  },
  {
    from: 'solutions/livestream-multi-chatroom/index.md',
    to: 'solutions/livestream-multi-chatroom/index.md',
    local: true,
    editUrlBase: PORTAL_EDIT_URL_BASE,
  },
  {
    from: 'solutions/private-live/index.md',
    to: 'solutions/private-live/index.md',
    local: true,
    editUrlBase: PORTAL_EDIT_URL_BASE,
  },
]

function pageLink(page) {
  return page.slug === 'index' ? `/${DEST_DIR}/` : `/${DEST_DIR}/${page.slug}`
}

export default {
  product: 'solutions',
  repoUrl: REPO_URL,
  // 远程源文件的默认编辑地址；本地 entry 用 editUrlBase 覆盖。
  editUrlBase: `${REPO_URL}/edit/main/`,
  entries: [
    ...pages.map(page => ({
      from: `${SOURCE_DIR}/${page.source}`,
      to: `${DEST_DIR}/${page.slug}.md`,
    })),
    ...localEntries,
  ],
  versionFiles: {},
  navItem: { text: '解决方案', link: '/solutions/', activeMatch: '^/solutions/' },
  sidebar: [
    {
      text: '解决方案总览',
      items: [{ text: '全部解决方案', link: '/solutions/' }],
    },
    {
      text: '智能客服（客户全场景方案）',
      items: [
        ...pages.map(page => ({ text: page.text, link: pageLink(page) })),
        { text: 'GitHub 仓库 ↗', link: REPO_URL },
      ],
    },
    {
      text: '商家多角色会话',
      items: [{ text: '技术方案', link: '/solutions/merchant-multi-role/' }],
    },
    {
      text: '直播方案',
      items: [
        { text: '单直播间多聊天室直播', link: '/solutions/livestream-multi-chatroom/' },
        { text: '私域直播', link: '/solutions/private-live/' },
      ],
    },
  ],
}
