export type CodeTokenType = 'plain' | 'keyword' | 'string' | 'comment' | 'tag' | 'property' | 'value' | 'punctuation'

export interface CodeToken {
  text: string
  type: CodeTokenType
}

export interface CodeFile {
  id: string
  name: string
  path: string
  language: string
  lines: CodeToken[][]
}

export interface CodeExample {
  id: string
  label: string
  icon: string
  files: CodeFile[]
}

export const token = (text: string, type: CodeTokenType = 'plain'): CodeToken => ({ text, type })

export const homeCodeExamples: readonly CodeExample[] = [
  {
    id: 'install',
    label: '安装依赖',
    icon: 'terminal',
    files: [
      {
        id: 'install-terminal',
        name: 'Terminal',
        path: 'vue3-uikit / Terminal',
        language: 'bash',
        lines: [
          [token('# 在 Vue 3 项目中安装 UIKit、SDK 与状态管理', 'comment')],
          [token('pnpm add @easemob-community/uikit-im @easemob-community/uikit-sdk-websdk5 pinia vue', 'value')],
        ],
      },
    ],
  },
  {
    id: 'register',
    label: '全局注册',
    icon: 'code',
    files: [
      {
        id: 'register-main',
        name: 'main.ts',
        path: 'src/main.ts',
        language: 'typescript',
        lines: [
          [token('import', 'keyword'), token(' { createApp } '), token('from', 'keyword'), token(' '), token("'vue'", 'string')],
          [token('import', 'keyword'), token(' { createPinia } '), token('from', 'keyword'), token(' '), token("'pinia'", 'string')],
          [token('import', 'keyword'), token(' UIKit '), token('from', 'keyword'), token(' '), token("'@easemob-community/uikit-im'", 'string')],
          [token('import', 'keyword'), token(' '), token("'@easemob-community/uikit-im/websdk5'", 'string')],
          [token('import', 'keyword'), token(' '), token("'@easemob-community/uikit-im/theme'", 'string')],
          [token('import', 'keyword'), token(' App '), token('from', 'keyword'), token(' '), token("'./App.vue'", 'string')],
          [],
          [token('const', 'keyword'), token(' app = '), token('createApp', 'value'), token('(App)')],
          [token('app.'), token('use', 'value'), token('('), token('createPinia', 'value'), token('())')],
          [token('app.'), token('use', 'value'), token('(UIKit)')],
          [token('app.'), token('mount', 'value'), token('('), token("'#app'", 'string'), token(')')],
        ],
      },
    ],
  },
  {
    id: 'component',
    label: '组件使用',
    icon: 'component',
    files: [
      {
        id: 'component-app',
        name: 'App.vue',
        path: 'src/App.vue',
        language: 'vue',
        lines: [
          [token('<template>', 'tag')],
          [token('  <'), token('em-button', 'tag'), token(' '), token('type', 'property'), token('=', 'punctuation'), token('"primary"', 'string'), token('>发送消息</'), token('em-button', 'tag'), token('>')],
          [token('</template>', 'tag')],
        ],
      },
    ],
  },
]
