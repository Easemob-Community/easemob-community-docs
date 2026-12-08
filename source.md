---
title: 获取源码
description: 获取 Vue UIKit、uni-app x UIKit 与音视频 CallKit（Vue 3、uni-app x、uni-app）源码与插件。
editLink: false
---

# 获取源码

本页汇总 Vue UIKit、uni-app X UIKit 与音视频 CallKit 的源码及插件市场入口。点击「获取源码」打开首选仓库，也可以直接复制 clone 命令；uni-app / uni-app X 插件同时发布在 DCloud 插件市场，HBuilderX 用户可一键导入。

<!--
百度埋点约定（data-track）：
- Vue UIKit：source-vue-im / source-vue-im-docs / source-vue-im-copy
- uni-app X UIKit：source-uniappx / source-uniappx-market / source-uniappx-docs / source-uniappx-copy
- uni-app X 单聊模板：source-uniappx-chat-only
- CallKit Vue 3：source-callkit-vue3 / source-callkit-vue3-docs / source-callkit-vue3-copy
- CallKit uni-app X：source-callkit-uniappx / source-callkit-uniappx-market / source-callkit-uniappx-docs / source-callkit-uniappx-copy
- CallKit uni-app：source-callkit-uniapp / source-callkit-uniapp-market / source-callkit-uniapp-docs / source-callkit-uniapp-copy
主按钮另有稳定 id：source-<source>-btn；插件市场按钮 id 为 source-<source>-market；按钮 class 为 source-download__btn。
-->

## Vue UIKit {#vue-im}

Vue UIKit 是面向 Vue 3 项目的即时通讯 UI 组件库，组件、主题与业务容器源码都在该仓库中；Demo 的在线体验与本地运行步骤见 [Demo 文档](https://doc.easemob.com/document/web/demo_vue.html)。

<SourceDownload
  source="vue-im"
  title="Vue UIKit"
  repo="https://github.com/Easemob-Community/easemob-uikit-vue"
  clone="git clone https://github.com/Easemob-Community/easemob-uikit-vue.git"
  docs="https://easemob-community-docs.easemob.com/guide/quickstart.html"
  docs-label="查看接入文档"
/>

## uni-app X UIKit {#uniappx}

uni-app X UIKit 与 Demo 位于同一仓库：`uni_modules/easemob-uikit-uni` 是插件本体，`demo/` 是覆盖 Android、iOS、鸿蒙、H5 与微信小程序的完整示例工程。插件本体也发布在 DCloud 插件市场，HBuilderX 可以直接导入。

<SourceDownload
  source="uniappx"
  title="uni-app X UIKit"
  repo="https://github.com/Easemob-Community/easemob-uikit-uniapp"
  clone="git clone https://github.com/Easemob-Community/easemob-uikit-uniapp.git"
  market="https://ext.dcloud.net.cn/plugin?id=30940"
  docs="https://doc.easemob.com/uikit/chatuikit/uniapp/demo_uniappx.html"
  docs-label="查看 Demo 运行文档"
/>

> GitHub 访问受限时，可通过上方「插件市场导入」在 HBuilderX 中安装插件本体；完整 demo 与 `templates/chat-only` 模板需要克隆仓库。

### 插件市场导入（HBuilderX）{#uniappx-market}

只把 UIKit 装进已有宿主工程时，用插件市场最省事：

1. 打开插件市场页面 [环信 IM UIKit（uni-app x）](https://ext.dcloud.net.cn/plugin?id=30940)，点击「下载插件并导入 HBuilderX」。
2. 在 HBuilderX 中选择目标宿主工程，插件会被放到该工程的 `uni_modules/easemob-uikit-uni/`，无需手动拷贝目录。
3. 按[快速开始](/uniapp/guide/quickstart.html)补齐 `easemob-websdk` 依赖、easycom 规则与 `EmKit.init()`。

> 插件市场只包含插件本体（`uni_modules/easemob-uikit-uni`），完整示例工程 `demo/` 与 `templates/chat-only` 只在仓库中提供；市场版本通常略滞后于仓库主干，需要最新修复时请用上面的仓库源码。

### 单聊模板 chat-only {#uniappx-chat-only}

只需要一个可运行的单聊页面时，可直接使用仓库中的 `templates/chat-only` 模板；克隆仓库后复制该目录即可，模板说明见[快速开始](https://easemob-community-docs.easemob.com/uniapp/guide/quickstart.html)。

<SourceDownload
  source="uniappx-chat-only"
  title="chat-only"
  repo="https://github.com/Easemob-Community/easemob-uikit-uniapp/tree/dev/templates/chat-only"
/>

## 音视频 CallKit {#callkit}

环信音视频 CallKit 围绕统一信令核心 `@easemob-community/callkit-core-v5` 提供 Vue 3 Web 组件库与两套移动 App 插件，支持 Web 与移动端跨端实时音视频互通。选型说明见 [CallKit 术语与架构模型](/callkit/guide/data-model.html)。

### CallKit Vue 3（Web）{#callkit-vue3}

面向 Vue 3 Web 应用的 1v1 与多人群聊音视频通话组件库（`@easemob-community/callkit-vue3-v5`），位于仓库 `packages/callkit-v5-vue3` 目录。

<SourceDownload
  source="callkit-vue3"
  title="CallKit Vue 3"
  repo="https://github.com/Easemob-Community/easemob-uikit-callkit/tree/dev/packages/callkit-v5-vue3"
  clone="git clone https://github.com/Easemob-Community/easemob-uikit-callkit.git"
  docs="/callkit/guide/quickstart.html"
  docs-label="查看接入文档"
/>

### CallKit uni-app X 插件（em-callkit-app-x）{#callkit-uniappx}

面向 uni-app X（Android / iOS，支持标准模式与蒸汽模式 Vapor，`.uvue`）的原生音视频通话插件，导入时由 HBuilderX 自动拉取匹配的 `em-agora-rtc-uts-x` 原生模块。

<SourceDownload
  source="callkit-uniappx"
  title="CallKit uni-app X (em-callkit-app-x)"
  repo="https://github.com/Easemob-Community/easemob-uikit-callkit/tree/dev/packages/callkit-uniappX-app"
  clone="git clone https://github.com/Easemob-Community/easemob-uikit-callkit.git"
  market="https://ext.dcloud.net.cn/plugin?id=31215"
  docs="/callkit/guide/quickstart-uniapp-x.html"
  docs-label="查看接入文档"
/>

### CallKit uni-app 插件（em-callkit-app）{#callkit-uniapp}

面向传统 uni-app（Android / iOS，Vue 3 + `.nvue`）的原生音视频通话插件，导入时由 HBuilderX 自动拉取匹配的 `em-agora-rtc-uts` 原生模块。

<SourceDownload
  source="callkit-uniapp"
  title="CallKit uni-app (em-callkit-app)"
  repo="https://github.com/Easemob-Community/easemob-uikit-callkit/tree/dev/packages/callkit-uniapp-app"
  clone="git clone https://github.com/Easemob-Community/easemob-uikit-callkit.git"
  market="https://ext.dcloud.net.cn/plugin?id=31217"
  docs="/callkit/guide/quickstart-uniapp.html"
  docs-label="查看接入文档"
/>
