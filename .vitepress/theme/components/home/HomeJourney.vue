<script setup lang="ts">
import AppIcon from '../AppIcon.vue'
import HomeSectionHeading from './HomeSectionHeading.vue'
import { journeySteps } from './home-content'
</script>

<template>
  <section class="home-section home-journey" aria-labelledby="home-journey-title">
    <div class="home-container">
      <HomeSectionHeading
        id="home-journey-title"
        eyebrow="From docs to production"
        title="不是读完文档，而是完成接入"
        description="每一步都对应明确产物和下一步入口，让文档真正参与从方案判断到平台上线的过程。"
        align="center"
      />
      <ol class="home-journey__steps">
        <li v-for="step in journeySteps" :key="step.number" class="home-journey__step home-reveal">
          <div class="home-journey__marker">
            <span>{{ step.number }}</span>
            <AppIcon :name="step.icon" />
          </div>
          <h3>{{ step.title }}</h3>
          <p>{{ step.description }}</p>
          <a :href="step.link">{{ step.linkText }}<AppIcon name="arrow-right" /></a>
        </li>
      </ol>
    </div>
  </section>
</template>
