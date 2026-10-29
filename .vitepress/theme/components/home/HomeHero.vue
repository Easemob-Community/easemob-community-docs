<script setup lang="ts">
import { ref } from 'vue'
import { motion, useReducedMotion } from 'motion-v'
import AppIcon from '../AppIcon.vue'
import HomeCodeShowcase from './HomeCodeShowcase.vue'
import { installCommand } from './home-content'
import { copyText } from './copy-text'

const shouldReduceMotion = useReducedMotion()
const copyStatus = ref('')

async function copyInstallCommand() {
  copyStatus.value = await copyText(installCommand) ? '安装命令已复制' : '复制失败，请手动选择命令'
}
</script>

<template>
  <section class="home-hero" aria-labelledby="home-hero-title">
    <div class="home-hero__ambient" aria-hidden="true" />
    <div class="home-container home-hero__container">
      <div class="home-hero__content">
        <div class="home-hero__badge">
          <AppIcon name="sparkles" />
          <span>环信开发者社区 · 开放文档与代码生态</span>
        </div>
        <h1 id="home-hero-title">
          把实时连接，<br>
          <span>带进每一个产品。</span>
        </h1>
        <p class="home-hero__description">
          从场景设计到代码接入，在一个站点查阅环信解决方案、社区代码生态、Vue UIKit 与 uni-app 技术文档，找到适合你的实现路径。
        </p>
        <div class="home-hero__actions">
          <motion.a
            class="home-button home-button--primary"
            href="/solutions/"
            :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
            :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
          >
            <span>查看解决方案</span><AppIcon name="arrow-right" />
          </motion.a>
          <motion.a
            class="home-button home-button--secondary"
            href="/guide/quickstart"
            :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
            :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
          >
            <span>快速接入 UIKit</span><AppIcon name="arrow-up-right" />
          </motion.a>
        </div>
        <div class="home-hero__install">
          <AppIcon name="terminal" />
          <code tabindex="0" aria-label="安装命令，可横向滚动">{{ installCommand }}</code>
          <button type="button" aria-label="复制安装命令" @click="copyInstallCommand">
            <AppIcon name="copy" />
          </button>
          <span class="home-hero__copy-status" role="status" aria-live="polite">{{ copyStatus }}</span>
        </div>
        <ul class="home-hero__signals" aria-label="文档覆盖范围">
          <li><AppIcon name="check" />Vue 3</li>
          <li><AppIcon name="check" />uni-app x</li>
          <li><AppIcon name="check" />业务解决方案</li>
          <li><AppIcon name="check" />开源生态</li>
        </ul>
      </div>
      <div class="home-hero__visual">
        <HomeCodeShowcase />
      </div>
    </div>
  </section>
</template>
