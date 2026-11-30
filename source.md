---
title: 获取源码
description: 获取 Vue UIKit 与 uni-app x（uniappX）UIKit 源码。
editLink: false
---

# 获取源码

本页汇总 Vue UIKit 与 uni-app X UIKit 的源码入口。点击「获取源码」打开首选仓库，也可以直接复制 clone 命令；uni-app X 插件同时发布在 DCloud 插件市场，HBuilderX 用户可一键导入。

<!--
百度埋点约定（data-track）：
- Vue UIKit：source-vue-im / source-vue-im-docs / source-vue-im-copy
- uni-app X UIKit：source-uniappx / source-uniappx-market / source-uniappx-docs / source-uniappx-copy
- uni-app X 单聊模板：source-uniappx-chat-only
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
