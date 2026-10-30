import { homeCodeExamples, token, type CodeExample } from './home-code-examples'

export interface ProductHomeShowcase {
  folder: string
  ariaLabel: string
  examples: readonly CodeExample[]
}

// Vue UIKit 首页：与社区首页一致的安装 / 注册 / 使用三段示例
export const vueHomeShowcase: ProductHomeShowcase = {
  folder: 'vue3-uikit',
  ariaLabel: 'Vue UIKit 代码工作台',
  examples: homeCodeExamples,
}

// uni-app UIKit 首页：uni-app x（蒸汽模式）接入链路，内容以 uniapp/guide/quickstart 为准
export const uniappHomeShowcase: ProductHomeShowcase = {
  folder: 'uniapp-uikit',
  ariaLabel: 'uniApp UIKit 代码工作台',
  examples: [
    {
      id: 'install',
      label: '安装依赖',
      icon: 'terminal',
      files: [
        {
          id: 'install-terminal',
          name: 'Terminal',
          path: 'uniapp-uikit / Terminal',
          language: 'bash',
          lines: [
            [token('# 安装 SDK（版本精确锁定），并把 UIKit 插件放入 uni_modules/', 'comment')],
            [token('npm install easemob-websdk@5.1.3', 'value')],
            [],
            [token('# 插件市场导入，或拷贝仓库中的 uni_modules/easemob-uikit-uni', 'comment')],
          ],
        },
      ],
    },
    {
      id: 'config',
      label: '工程配置',
      icon: 'code',
      files: [
        {
          id: 'config-pages',
          name: 'pages.json',
          path: 'pages.json',
          language: 'json',
          lines: [
            [token('{', 'punctuation')],
            [token('  '), token('"easycom"', 'property'), token(': {', 'punctuation')],
            [token('    '), token('"autoscan"', 'property'), token(': '), token('true', 'value'), token(',', 'punctuation')],
            [token('    '), token('"custom"', 'property'), token(': {', 'punctuation')],
            [token('      '), token('"^em-([a-z-]+)-page$"', 'string'), token(': '), token('"@/uni_modules/easemob-uikit-uni/components/pages/em-$1-page/em-$1-page.vue"', 'string')],
            [token('    }', 'punctuation'), token(',', 'punctuation')],
            [token('  }', 'punctuation')],
            [token('}', 'punctuation')],
            [],
            [token('// 原子组件走插件内置 easycom，零配置；', 'comment')],
            [token('// 页面组件需声明 custom 规则才会被扫描到', 'comment')],
          ],
        },
      ],
    },
    {
      id: 'init',
      label: '初始化',
      icon: 'component',
      files: [
        {
          id: 'init-app',
          name: 'App.uvue',
          path: 'App.uvue',
          language: 'vue',
          lines: [
            [token('<script setup lang="ts">', 'tag')],
            [token('import', 'keyword'), token(' { onLaunch } '), token('from', 'keyword'), token(' '), token("'@dcloudio/uni-app'", 'string')],
            [token('import', 'keyword'), token(' { EmKit, initTheme } '), token('from', 'keyword'), token(' '), token("'@/uni_modules/easemob-uikit-uni/libs'", 'string')],
            [],
            [token('onLaunch', 'value'), token('(() => {')],
            [token('  '), token('initTheme', 'value'), token('()'), token('  '), token('// 早于首屏执行', 'comment')],
            [],
            [token('  EmKit.'), token('init', 'value'), token('({')],
            [token('    '), token('appkey', 'property'), token(': '), token("'your-appkey'", 'string'), token(',')],
            [token('    '), token('onTokenWillExpire', 'property'), token(': '), token('async', 'keyword'), token(' () => {')],
            [token('      '), token('// 向业务服务端换取新 token，UIKit 自动 renewToken', 'comment')],
            [token('      const res = '), token('await', 'keyword'), token(' '), token('uni', 'value'), token('.'), token('request', 'value'), token('({')],
            [token("        url: 'https://your-api.example.com/im/token',", 'string')],
            [token('      })')],
            [token('      '), token('return', 'keyword'), token(' res.data.token')],
            [token('    }')],
            [token('  })')],
            [token('})')],
            [token('</script>', 'tag')],
          ],
        },
      ],
    },
  ],
}
