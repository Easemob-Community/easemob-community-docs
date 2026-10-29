<script setup lang="ts">
import { MotionConfig } from 'motion-v'
import HomeHero from './HomeHero.vue'
import HomeEcosystem from './HomeEcosystem.vue'
import HomeJourney from './HomeJourney.vue'
import HomeSolutions from './HomeSolutions.vue'
import HomeCommunity from './HomeCommunity.vue'
</script>

<template>
  <MotionConfig reduced-motion="user">
    <main class="community-home-page">
      <HomeHero />
      <HomeEcosystem />
      <HomeJourney />
      <HomeSolutions />
      <HomeCommunity />
    </main>
  </MotionConfig>
</template>
