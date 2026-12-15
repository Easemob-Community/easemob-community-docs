import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vite'
import { vitepressDemo } from 'vite-plugin-vitepress-demo'

const vueRoot = resolve(process.cwd(), process.env.VUE_UIKIT_ROOT || '../easemob-uikit-vue')
const uniappRoot = resolve(process.cwd(), process.env.UNIAPP_UIKIT_ROOT || '../easemob-uikit-uniapp')
const callkitRoot = resolve(process.cwd(), process.env.CALLKIT_UIKIT_ROOT || '../easemob-uikit-callkit')

function readVersion(path: string): string {
  return JSON.parse(readFileSync(path, 'utf8')).version
}

const uikitVersion = readVersion(resolve(vueRoot, 'packages/uikit-im/package.json'))
const uikitCoreVersion = readVersion(resolve(vueRoot, 'packages/uikit-core/package.json'))
const chatroomPkgPath = resolve(vueRoot, 'packages/uikit-chatroom/package.json')
const uikitChatroomVersion = existsSync(chatroomPkgPath) ? readVersion(chatroomPkgPath) : ''
const uniappVersion = readVersion(resolve(uniappRoot, 'uni_modules/easemob-uikit-uni/package.json'))
const callkitPkgPath = resolve(callkitRoot, 'packages/callkit-uniapp-app/uni_modules/em-callkit-app/package.json')
const callkitVersion = existsSync(callkitPkgPath) ? readVersion(callkitPkgPath) : ''

function getSdkVersion(): string {
  const require = createRequire(import.meta.url)
  let dir = dirname(require.resolve('easemob-websdk'))
  while (dir !== dirname(dir)) {
    const sdkPackagePath = resolve(dir, 'package.json')
    if (existsSync(sdkPackagePath)) {
      const sdkPackage = JSON.parse(readFileSync(sdkPackagePath, 'utf8')) as { name?: string, version?: string }
      if (sdkPackage.name === 'easemob-websdk')
        return sdkPackage.version ?? 'unknown'
    }
    dir = dirname(dir)
  }
  return 'unknown'
}

function rewriteDemoSrc(): Plugin {
  return {
    name: 'docs:rewrite-demo-src',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0]
      if (!file.endsWith('.md') || !code.includes('src="./demo/'))
        return
      const name = basename(file, '.md')
      if (!existsSync(resolve(dirname(file), name, 'demo')))
        return
      return code.replaceAll('src="./demo/', `src="./${name}/demo/`)
    },
  }
}

export default defineConfig({
  plugins: [
    rewriteDemoSrc(),
    vitepressDemo(),
  ],
  resolve: {
    dedupe: ['vue', 'pinia'],
    alias: {
      '@easemob-community/uikit-core': resolve(vueRoot, 'packages/uikit-core/src'),
      '@easemob-community/uikit-im': resolve(vueRoot, 'packages/uikit-im/src'),
      '@easemob-community/uikit-chatroom': resolve(vueRoot, 'packages/uikit-chatroom/src'),
      '@easemob-community/uikit-sdk-contract': resolve(vueRoot, 'packages/uikit-sdk-contract/src'),
    },
  },
  define: {
    __EASEMOB_SDK_VERSION__: JSON.stringify(getSdkVersion()),
    __EASEMOB_UIKIT_VERSION__: JSON.stringify(uikitVersion),
    __EASEMOB_UIKIT_CORE_VERSION__: JSON.stringify(uikitCoreVersion),
    __EASEMOB_UIKIT_CHATROOM_VERSION__: JSON.stringify(uikitChatroomVersion),
    __EASEMOB_UIKIT_UNIAPP_VERSION__: JSON.stringify(uniappVersion),
    __EASEMOB_UIKIT_CALLKIT_VERSION__: JSON.stringify(callkitVersion),
    'import.meta.env.EASEMOB_UIKIT_VERSION': JSON.stringify(uikitVersion),
    'import.meta.env.EASEMOB_UIKIT_CORE_VERSION': JSON.stringify(uikitCoreVersion),
    'import.meta.env.EASEMOB_UIKIT_CHATROOM_VERSION': JSON.stringify(uikitChatroomVersion),
    'import.meta.env.EASEMOB_UIKIT_UNIAPP_VERSION': JSON.stringify(uniappVersion),
    'import.meta.env.EASEMOB_UIKIT_CALLKIT_VERSION': JSON.stringify(callkitVersion),
  },
})
