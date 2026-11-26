import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertPlatformAuthoring } from './platform-authoring.mjs'
import { assertPublicContent } from './sync-content.mjs'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const outDir = resolve(projectRoot, process.argv[2] || '.content')
assertPublicContent(outDir)
assertPlatformAuthoring(outDir)
console.log(`Public content checks passed: ${outDir}`)
