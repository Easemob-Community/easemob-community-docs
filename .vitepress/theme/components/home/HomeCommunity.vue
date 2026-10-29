<script setup lang="ts">
import { motion, useReducedMotion } from 'motion-v'
import AppIcon from '../AppIcon.vue'

const shouldReduceMotion = useReducedMotion()
</script>

<template>
  <section class="home-section home-community" aria-labelledby="home-community-title">
    <div class="home-container">
      <div class="home-community__panel home-reveal">
        <div class="home-community__icon" aria-hidden="true"><AppIcon name="github" /></div>
        <p class="home-eyebrow">Build with the community</p>
        <h2 id="home-community-title">在真实代码中，复用社区经验。</h2>
        <p class="home-community__description">
          从文档到插件、扩展示例和完整项目，环信开发者社区把可复用的实现放在开放仓库中。找到你的起点，也把新的实践带回来。
        </p>
        <div class="home-community__actions">
          <motion.a
            class="home-button home-button--primary"
            href="https://github.com/Easemob-Community"
            target="_blank"
            rel="noopener noreferrer"
            :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
            :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
          >
            <AppIcon name="github" /><span>访问社区 GitHub</span><AppIcon name="arrow-up-right" />
          </motion.a>
          <motion.a
            class="home-button home-button--secondary"
            href="/vue/"
            :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
            :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
          >
            <AppIcon name="book" /><span>进入开发文档</span><AppIcon name="arrow-right" />
          </motion.a>
        </div>
        <ul class="home-community__topics" aria-label="社区内容">
          <li>社区插件</li>
          <li>示例项目</li>
          <li>集成经验</li>
        </ul>
      </div>
    </div>
  </section>
</template>
