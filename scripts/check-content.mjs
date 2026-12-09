import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertChangelogDocLinks, hasGeneratedChangelogFragments } from './changelog-doc-links.mjs'
import { assertPlatformAuthoring } from './platform-authoring.mjs'
import { assertPublicContent } from './sync-content.mjs'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const outDir = resolve(projectRoot, process.argv[2] || '.content')
assertPublicContent(outDir)
// 更新日志链接的标题与锚点校验依赖构建期生成的 `.vitepress/gen` 片段；
// 产物目录（`.vitepress/dist`）只有渲染后的 HTML，且锚点已在内容检查阶段验过。
if (hasGeneratedChangelogFragments(outDir))
  assertChangelogDocLinks(outDir)
assertPlatformAuthoring(outDir)
console.log(`Public content checks passed: ${outDir}`)
