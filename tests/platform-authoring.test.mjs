import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  assertPlatformAuthoring,
  validatePlatformAuthoring,
  validatePlatformContentTree,
} from '../scripts/platform-authoring.mjs'

function errorsFor(markdown) {
  return validatePlatformAuthoring(markdown, 'fixture.md')
}

test('a well-formed platform block passes validation', () => {
  const markdown = `<UniAppPlatformTabs>
<template #android>

Android 内容。

</template>
<template #harmony>

HarmonyOS 内容。

</template>
</UniAppPlatformTabs>
`
  assert.deepEqual(errorsFor(markdown), [])
})

test('an explicit platforms attribute must match the provided slots', () => {
  const markdown = `<UniAppPlatformTabs platforms="android,harmony">
<template #android>a</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
`
  assert.deepEqual(errorsFor(markdown), [])

  const missingSlot = markdown.replace('platforms="android,harmony"', 'platforms="android,harmony,ios"')
  assert.match(errorsFor(missingSlot).join('\n'), /未知平台|缺失/)

  const missingSlotTwo = `<UniAppPlatformTabs platforms="android,harmony">
<template #android>a</template>
</UniAppPlatformTabs>
`
  assert.match(errorsFor(missingSlotTwo).join('\n'), /至少需要两个/)
})

test('unknown, duplicated or mismatched platform slots are rejected', () => {
  const unknown = `<UniAppPlatformTabs>
<template #android>a</template>
<template #ios>i</template>
</UniAppPlatformTabs>
`
  assert.match(errorsFor(unknown).join('\n'), /未知平台 "ios"/)

  const duplicate = `<UniAppPlatformTabs>
<template #android>a</template>
<template #android>b</template>
</UniAppPlatformTabs>
`
  assert.match(errorsFor(duplicate).join('\n'), /重复/)

  const undeclared = `<UniAppPlatformTabs platforms="android">
<template #android>a</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
`
  assert.match(errorsFor(undeclared).join('\n'), /未在 platforms 声明/)
})

test('platform blocks must stay at the top level and cannot nest', () => {
  const indented = `- 列表项

  <UniAppPlatformTabs>
  <template #android>a</template>
  <template #harmony>h</template>
  </UniAppPlatformTabs>
`
  assert.match(errorsFor(indented).join('\n'), /页面顶层/)

  const nested = `<UniAppPlatformTabs>
<template #android>
<UniAppPlatformTabs>
<template #android>a</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
`
  assert.match(errorsFor(nested).join('\n'), /不能嵌套/)
})

test('unclosed platform blocks are reported', () => {
  assert.match(errorsFor('<UniAppPlatformTabs>\n<template #android>a</template>').join('\n'), /未闭合/)
})

test('every fence inside a code group needs a title', () => {
  const markdown = `::: code-group

\`\`\`bash [npm]
npm install
\`\`\`

\`\`\`bash
pnpm add
\`\`\`

:::
`
  const errors = errorsFor(markdown)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /code-group.*\[标题\]/)
})

test('titled code groups and unrelated fences pass validation', () => {
  const markdown = `\`\`\`bash
# 普通代码块不要求标题
npm install
\`\`\`

::: code-group

\`\`\`bash [npm]
npm install
\`\`\`

\`\`\`bash [pnpm]
pnpm add
\`\`\`

:::
`
  assert.deepEqual(errorsFor(markdown), [])
})

test('content tree validation walks markdown files and reports file paths', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'platform-authoring-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  mkdirSync(join(root, 'guide'), { recursive: true })
  mkdirSync(join(root, 'clean'), { recursive: true })
  writeFileSync(join(root, 'guide', 'ok.md'), `<UniAppPlatformTabs>
<template #android>a</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
`)
  writeFileSync(join(root, 'guide', 'bad.md'), `<UniAppPlatformTabs>
<template #android>a</template>
<template #ios>i</template>
</UniAppPlatformTabs>
`)
  writeFileSync(join(root, 'clean', 'ok.md'), `<UniAppPlatformTabs>
<template #android>a</template>
<template #harmony>h</template>
</UniAppPlatformTabs>
`)

  const errors = validatePlatformContentTree(root)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /guide\/bad\.md:\d+/)
  assert.match(errors[0], /未知平台 "ios"/)

  assert.throws(() => assertPlatformAuthoring(root), /Platform authoring checks failed/)
  assert.doesNotThrow(() => assertPlatformAuthoring(join(root, 'clean')))
})
