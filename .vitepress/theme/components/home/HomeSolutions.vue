<script setup lang="ts">
import AppIcon from '../AppIcon.vue'
import HomeSectionHeading from './HomeSectionHeading.vue'
import { solutions } from './home-content'
</script>

<template>
  <section class="home-section home-solutions" aria-labelledby="home-solutions-title">
    <div class="home-container">
      <HomeSectionHeading
        id="home-solutions-title"
        eyebrow="Real-world solutions"
        title="从真实业务问题开始"
        description="不只提供组件，也提供角色、会话、架构和部署如何组合在一起的完整答案。"
      />
      <div class="home-solutions__grid">
        <article v-for="solution in solutions" :key="solution.title" class="home-solution-card home-reveal">
          <a class="home-solution-card__visual" :class="`home-solution-card__visual--${solution.visual}`" :href="solution.link" tabindex="-1" aria-hidden="true">
            <img
              v-if="solution.image"
              :src="solution.image"
              alt="商家多角色会话的会话界面"
              width="1440"
              height="1100"
              loading="lazy"
            >
            <div v-else class="home-solution-card__conversation">
              <span class="home-solution-card__agent"><AppIcon name="message" /></span>
              <div class="home-solution-card__bubble home-solution-card__bubble--visitor">你好，我需要帮助</div>
              <div class="home-solution-card__bubble home-solution-card__bubble--ai">AI 助手正在应答</div>
              <div class="home-solution-card__bubble home-solution-card__bubble--agent">已为你转接人工坐席</div>
            </div>
          </a>
          <div class="home-solution-card__body">
            <p class="home-solution-card__eyebrow">{{ solution.eyebrow }}</p>
            <h3>{{ solution.title }}</h3>
            <p>{{ solution.description }}</p>
            <a :href="solution.link">{{ solution.linkText }}<AppIcon name="arrow-right" /></a>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
