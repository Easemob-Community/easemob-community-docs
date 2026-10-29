<script setup lang="ts">
withDefaults(defineProps<{
  id: string
  eyebrow: string
  title: string
  description?: string
  align?: 'left' | 'center'
}>(), {
  description: '',
  align: 'left',
})
</script>

<template>
  <div class="home-section-heading" :class="`home-section-heading--${align}`">
    <p class="home-eyebrow">{{ eyebrow }}</p>
    <h2 :id="id">{{ title }}</h2>
    <p v-if="description" class="home-section-heading__description">{{ description }}</p>
  </div>
</template>
