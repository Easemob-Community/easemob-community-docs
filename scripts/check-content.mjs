import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertPublicContent } from './sync-content.mjs'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const outDir = resolve(projectRoot, process.argv[2] || '.content')
assertPublicContent(outDir)
console.log(`Public content checks passed: ${outDir}`)
