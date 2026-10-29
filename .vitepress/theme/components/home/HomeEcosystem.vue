<script setup lang="ts">
import { motion, useReducedMotion } from 'motion-v'
import AppIcon from '../AppIcon.vue'
import HomeSectionHeading from './HomeSectionHeading.vue'
import { ecosystemCards } from './home-content'

const shouldReduceMotion = useReducedMotion()
</script>

<template>
  <section class="home-section home-ecosystem" aria-labelledby="home-ecosystem-title">
    <div class="home-container">
      <HomeSectionHeading
        id="home-ecosystem-title"
        eyebrow="Developer ecosystem"
        title="从场景到代码，一个入口"
        description="不再在分散的仓库和文档之间反复寻找。按业务目标进入，再沿着清晰的接入路径抵达可运行代码。"
      />
      <div class="home-ecosystem__grid">
        <div
          v-for="card in ecosystemCards"
          :key="card.title"
          class="home-ecosystem__item home-reveal"
          :class="`home-ecosystem__item--${card.tone}`"
        >
          <motion.a
            class="home-ecosystem__card"
            :class="`home-ecosystem__card--${card.tone}`"
            :href="card.link"
            :target="card.link.startsWith('http') ? '_blank' : undefined"
            :rel="card.link.startsWith('http') ? 'noopener noreferrer' : undefined"
            :whileHover="{ y: shouldReduceMotion ? 0 : -4 }"
            :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 28 }"
          >
            <div class="home-ecosystem__topline">
              <span class="home-icon-box"><AppIcon :name="card.icon" /></span>
              <AppIcon name="arrow-up-right" />
            </div>
            <div class="home-ecosystem__copy">
              <h3>{{ card.title }}</h3>
              <p>{{ card.description }}</p>
            </div>
            <div v-if="card.tone === 'solutions'" class="home-ecosystem__flow" aria-hidden="true">
              <span>业务场景</span><AppIcon name="arrow-right" /><span>架构设计</span><AppIcon name="arrow-right" /><span>代码接入</span>
            </div>
            <div v-else-if="card.tone === 'vue'" class="home-ecosystem__mini-code" aria-hidden="true">
              <span>&lt;template&gt;</span>
              <code>&lt;em-button type="primary" /&gt;</code>
              <span>&lt;/template&gt;</span>
            </div>
            <ul v-else-if="card.platforms" class="home-ecosystem__platforms" aria-label="支持平台">
              <li v-for="platform in card.platforms" :key="platform">{{ platform }}</li>
            </ul>
            <div v-else class="home-ecosystem__repo" aria-hidden="true">
              <AppIcon name="github" /><span>Easemob-Community</span>
            </div>
            <span class="home-ecosystem__link">{{ card.linkText }}<AppIcon name="arrow-right" /></span>
          </motion.a>
        </div>
      </div>
    </div>
  </section>
</template>
