/**
 * 站内搜索分词器：把中文切成相邻二字组合。
 *
 * VitePress 本地搜索（MiniSearch）默认按空格和标点切词，一整句中文（例如
 * “消息发送失败后如何重试”）会被当成一个超长 token，于是搜索“重试”“发送失败”
 * 这类词完全命中不了。这里在默认切分的基础上，把连续的 CJK 片段再切成
 * 相邻二字组合（单字片段保留单字），英文/数字仍按原规则切分并转小写。
 *
 * 约束：这个函数会被 VitePress 的 serializeFunctions 序列化进客户端，
 * 客户端用 `new Function('return ' + fn.toString())()` 还原后继续给查询分词，
 * 所以函数体必须自包含——不能引用模块作用域里的常量、正则或工具函数。
 *
 * 索引侧与查询侧必须使用同一个分词器，否则中文查询会与索引 token 对不上。
 */
export function tokenizeDocsText(text) {
  const tokens = []
  const cjk = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+$/
  for (const chunk of String(text ?? '').split(/[\s\p{Z}\p{P}]+/u)) {
    if (!chunk) continue
    const parts = chunk.split(/([\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+)/u)
    for (const part of parts) {
      if (!part) continue
      if (cjk.test(part)) {
        if (part.length === 1) {
          tokens.push(part)
          continue
        }
        for (let index = 0; index + 1 < part.length; index += 1)
          tokens.push(part.slice(index, index + 2))
      }
      else {
        tokens.push(part.toLowerCase())
      }
    }
  }
  return tokens
}
