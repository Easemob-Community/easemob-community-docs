import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)

function read(relativePath) {
  return readFileSync(new URL(relativePath, root), 'utf8')
}

function assertFile(relativePath) {
  assert.equal(
    existsSync(new URL(relativePath, root)),
    true,
    `${relativePath} should exist`,
  )
  return read(relativePath)
}

const tokensFile = '.vitepress/theme/styles/tokens.css'
const navigationFile = '.vitepress/theme/styles/navigation.css'
const styleFile = '.vitepress/theme/style.css'

function assertDeclarations(source, declarations, context) {
  for (const [property, value] of declarations) {
    const pattern = new RegExp(`${property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*;`)
    assert.match(source, pattern, `${context} should declare ${property}: ${value}`)
  }
}

test('the theme exposes the shared spacing, radius, motion, shadow and navigation tokens', () => {
  const tokens = assertFile(tokensFile)

  assertDeclarations(tokens, [
    ['--doc-space-1', '4px'],
    ['--doc-space-2', '8px'],
    ['--doc-space-3', '12px'],
    ['--doc-space-4', '16px'],
    ['--doc-space-5', '24px'],
    ['--doc-space-6', '32px'],
    ['--doc-space-7', '48px'],
    ['--doc-radius-sm', '6px'],
    ['--doc-radius-md', '8px'],
    ['--doc-radius-lg', '12px'],
    ['--doc-radius-xl', '16px'],
    ['--doc-radius-pill', '999px'],
    ['--doc-motion-fast', '140ms'],
    ['--doc-motion-base', '180ms'],
    ['--doc-motion-slow', '240ms'],
    ['--doc-motion-ease-standard', 'cubic-bezier(0.4, 0, 0.2, 1)'],
    ['--doc-motion-ease-decel', 'cubic-bezier(0, 0, 0.2, 1)'],
    ['--doc-motion-ease-accel', 'cubic-bezier(0.4, 0, 1, 1)'],
    ['--doc-nav-hover-bg', 'var(--vp-c-bg-soft)'],
  ], 'tokens.css')

  assert.match(tokens, /--doc-shadow-sm\s*:/)
  assert.match(tokens, /--doc-shadow-lg\s*:/)
  // 小字号文字必须使用加深档品牌色，不能直接用品牌填充色
  assertDeclarations(tokens, [
    ['--doc-link-text', 'hsl(203, 100%, 33%)'],
    ['--doc-nav-active-text', 'hsl(203, 100%, 33%)'],
  ], 'tokens.css')
  assert.match(tokens, /\.dark\s*\{[^}]*--doc-link-text\s*:\s*hsl\(203,\s*100%,\s*62%\)/s)
  assert.match(tokens, /\.dark\s*\{[^}]*--doc-nav-active-text\s*:/s)
  assert.match(tokens, /--doc-shadow-lg\s*:[^;]*var\(--vp-c-bg\)|--doc-shadow-lg\s*:[^;]*rgba|--doc-shadow-lg\s*:[^;]*hsl/)
  assert.match(tokens, /--doc-nav-active-bg\s*:/)

  // 品牌变量仍然由 tokens 统一持有，style.css 不再保留第二份
  assert.match(tokens, /:root\s*\{[^}]*--vp-c-brand-1\s*:/s)
  assert.match(tokens, /\.dark\s*\{[^}]*--vp-c-brand-1\s*:/s)
  assert.match(tokens, /\.dark\s*\{[^}]*--doc-nav-hover-bg\s*:/s)
  assert.match(tokens, /\.dark\s*\{[^}]*--doc-nav-active-bg\s*:/s)
  assert.match(tokens, /\.dark\s*\{[^}]*--doc-shadow-lg\s*:/s)
})

test('style.css is an entry point that imports the split theme layers once', () => {
  const style = assertFile(styleFile)

  assert.match(style, /@import\s+['"]\.\/styles\/tokens\.css['"]\s*;/)
  assert.match(style, /@import\s+['"]\.\/styles\/navigation\.css['"]\s*;/)
  assert.match(style, /@import\s+['"]\.\/styles\/content\.css['"]\s*;/)

  // 迁移后不能保留两份互相覆盖的旧规则
  assert.doesNotMatch(style, /--vp-c-brand-1\s*:/)
  assert.doesNotMatch(style, /\.VPSidebarItem/)
  assert.doesNotMatch(style, /\.vp-doc\s+table/)
})

test('the content layer owns table scrolling, native table layout and readable cells', () => {
  const content = assertFile('.vitepress/theme/styles/content.css')

  // 滚动、边框、外圆角由 wrapper 承担
  assert.match(
    content,
    /\.doc-table-wrapper\s*\{[^}]*overflow-x:\s*auto/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper\s*\{[^}]*border:\s*1px solid var\(--vp-c-divider\)/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper\s*\{[^}]*border-radius:\s*var\(--doc-radius-lg\)/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--vp-c-brand-1\)/s,
  )

  // table 恢复原生布局与独立边框模型
  assert.match(
    content,
    /\.vp-doc\s+\.doc-table-wrapper\s+table\s*\{[^}]*display:\s*table/s,
  )
  assert.match(content, /border-collapse:\s*separate/)
  assert.match(content, /border-spacing:\s*0/)
  assert.match(content, /\.vp-doc\s+\.doc-table-wrapper\s+table\s*\{[^}]*width:\s*100%/s)

  // 表头与单元格规则
  assert.match(
    content,
    /\.doc-table-wrapper\s+thead[^{]*\{[^}]*background-color:\s*var\(--vp-c-bg-soft\)/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper\s+th[^{]*\{[^}]*font-size:\s*0\.8125rem/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper\s+th[^{]*\{[^}]*white-space:\s*normal/s,
  )
  assert.match(
    content,
    /\.doc-table-wrapper\s+th[^{]*\{[^}]*padding:\s*var\(--doc-space-3\)\s+var\(--doc-space-4\)/s,
  )

  // 旧的首列 nowrap 规则必须消失
  assert.doesNotMatch(content, /td:first-child\s*\{[^}]*white-space:\s*nowrap/s)

  // 正文链接使用高对比加深档，避免品牌填充色直接用于小字号
  assert.match(content, /\.vp-doc\s+a\s*\{[^}]*color:\s*var\(--doc-link-text\)/s)
})

test('the sidebar ships explicit group, hover, active, focus and mobile target rules', () => {
  const navigation = assertFile(navigationFile)

  assert.match(navigation, /\.VPSidebar\s+\.VPSidebarItem/)
  assert.match(navigation, /\.VPSidebarItem\.level-0/)
  assert.match(navigation, /\.VPSidebarItem\.level-1/)
  assert.match(navigation, /\.VPSidebarItem\.level-2/)
  assert.match(navigation, /\.VPSidebarItem[^{]*>\s*\.item/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.link/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.text/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.items/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.caret/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.collapsed/)
  assert.match(navigation, /\.VPSidebarItem[^{]*\.is-active/)

  // hover 使用中性软底
  assert.match(
    navigation,
    /\.VPSidebarItem\.is-link\s*>\s*\.item\s*>\s*\.link:hover[^{]*\{[^}]*background-color:\s*var\(--doc-nav-hover-bg\)/s,
  )
  // active 同时使用品牌软底、高对比 active 文字与 600 字重，不只依赖颜色
  assert.match(navigation, /\.VPSidebarItem\.is-active[^{]*\{[^}]*background-color:\s*var\(--doc-nav-active-bg\)/s)
  assert.match(navigation, /\.VPSidebarItem\.is-active[^{]*\{[^}]*font-weight:\s*600/s)
  assert.match(navigation, /\.VPSidebarItem\.is-active[^{]*\{[^}]*color:\s*var\(--doc-nav-active-text\)/s)
  // 键盘焦点必须是可见的 2px 品牌色轮廓
  assert.match(navigation, /:focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--vp-c-brand-1\)/s)
  assert.match(navigation, /outline-offset:\s*2px|outline-offset:\s*3px/)
  // 相邻条目之间必须有明确间隙，避免胶囊粘连
  assert.match(
    navigation,
    /\.VPSidebarItem[^{]*\+\s*\.VPSidebarItem[^{]*\{[^}]*margin-top:\s*var\(--doc-space-1\)/s,
  )
  // caret 只做短旋转
  assert.match(navigation, /\.caret-icon[^{]*\{[^}]*transition:\s*transform\s+var\(--doc-motion-fast\)/s)
  // 移动端热区至少 44px
  assert.match(navigation, /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*\.VPSidebarItem[^{]*\.link[^{]*\{[^}]*min-height:\s*44px/s)
  assert.match(navigation, /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*\.caret[^{]*\{[^}]*width:\s*44px/s)
  assert.match(navigation, /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*\.caret[^{]*\{[^}]*height:\s*44px/s)
  // 侧栏动效必须有 reduced-motion 降级
  assert.match(navigation, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\.VPSidebarItem/s)
})

const indexFile = '.vitepress/theme/index.ts'
const motionFile = '.vitepress/theme/styles/motion.css'
const switcherFile = '.vitepress/theme/components/UiKitDocsSwitcher.vue'
const changelogFile = '.vitepress/components/ChangelogTabs.vue'
const layoutFile = '.vitepress/theme/Layout.vue'

test('the motion layer keeps local sidebar motion without whole-page route snapshots', () => {
  const style = assertFile(styleFile)
  assert.match(style, /@import\s+['"]\.\/styles\/motion\.css['"]\s*;/)

  const motion = assertFile(motionFile)

  // 文档直接切换，避免新旧全文和侧栏在路由快照中叠化、位移
  assert.doesNotMatch(motion, /data-doc-route-transition/)
  assert.doesNotMatch(motion, /::view-transition-(?:old|new)\(root\)/)
  assert.doesNotMatch(motion, /doc-route-(?:in|out)/)

  // 侧栏折叠只做 caret 旋转 + 子项淡入位移，不测量高度
  assert.match(motion, /var\(--doc-motion-base\)/)
  assert.match(motion, /var\(--doc-motion-ease-decel\)/)
  assert.match(motion, /@keyframes\s+doc-sidebar-items-in/)
  assert.match(motion, /animation:\s*doc-sidebar-items-in\s+var\(--doc-motion-base\)/)
  assert.match(motion, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)

  // 禁止新增 width/height/padding 等布局动画（暗色 clip-path 在 Layout.vue 中保留）
  assert.doesNotMatch(motion, /^\s*(?:height|min-height|max-height|width|min-width|max-width|padding|margin)\s*:/m)
})

test('document navigation stays direct and preserves route analytics', () => {
  const index = assertFile(indexFile)

  // 不为文档路由创建整页 View Transition，避免切换时产生全文重影和抖动
  assert.doesNotMatch(index, /startViewTransition/)
  assert.doesNotMatch(index, /onBeforeRouteChange/)
  assert.doesNotMatch(index, /pendingRouteTransition/)
  assert.doesNotMatch(index, /data-doc-route-transition/)
  assert.doesNotMatch(index, /import\s*\{\s*nextTick\s*\}\s*from\s*'vue'/)

  // 直接导航仍保留 SSR 防护和百度统计
  assert.match(index, /onAfterRouteChanged/)
  assert.match(index, /typeof window === 'undefined'/)
  assert.match(index, /_hmt\?\.push\(\['_trackPageview',\s*to\]\)/)
})

test('every new animation has its own reduced-motion fallback', () => {
  const switcher = assertFile(switcherFile)
  const changelog = assertFile(changelogFile)
  const navigation = assertFile(navigationFile)

  assert.match(switcher, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  assert.match(changelog, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  assert.match(navigation, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  // 侧栏折叠动画消费统一 motion token
  assert.match(switcher, /var\(--doc-motion-(fast|base)\)/)
  assert.match(changelog, /var\(--doc-motion-(fast|base)\)/)

  // 暗色圆形扩散仍保留 320ms clip-path，路由不得覆盖它
  const layout = assertFile(layoutFile)
  assert.match(layout, /clipPath/)
  assert.match(layout, /duration:\s*320/)
})

test('custom components consume the shared radius/motion tokens and avoid hardcoded values', () => {
  const components = [
    '.vitepress/components/DocsConfigPanel.vue',
    '.vitepress/components/ChangelogTabs.vue',
    '.vitepress/components/IconGallery.vue',
    '.vitepress/theme/DemoBlock.vue',
  ]

  for (const file of components) {
    const source = assertFile(file)
    assert.match(source, /var\(--doc-radius-(sm|md|lg|pill)\)/, `${file} should use a radius token`)
    assert.doesNotMatch(source, /border-radius:\s*(4|6|8|10|12)px/, `${file} should not hardcode a radius`)
  }

  for (const file of components.filter(file => !file.endsWith('DemoBlock.vue'))) {
    const source = assertFile(file)
    assert.match(source, /var\(--doc-motion-(fast|base)\)/, `${file} should use a motion token`)
    assert.match(source, /@media\s*\(prefers-reduced-motion:\s*reduce\)/, `${file} needs a reduced-motion fallback`)
  }

  // demo 展开态由插件的 .expand 类驱动，操作栏必须保持可见
  const content = assertFile('.vitepress/theme/styles/content.css')
  assert.match(content, /\.code-box\.expand\s+\.code-box-actions/)
})
