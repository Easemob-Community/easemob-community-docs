<script setup lang="ts">
defineProps<{
  name?: string
  text?: string
  tagline?: string
  version?: string
}>()
</script>

<template>
  <h1 class="heading">
    <span v-if="name" class="name clip">
      <span v-html="name"></span>
      <small v-if="version" class="uikit-hero-version doc-badge">{{ version }}</small>
    </span>
    <span v-if="text" class="text" v-html="text"></span>
  </h1>
  <p v-if="tagline" class="tagline" v-html="tagline"></p>
</template>

<style scoped>
.heading {
  display: flex;
  flex-direction: column;
}

.name,
.text {
  width: fit-content;
  line-height: 40px;
  font-size: 32px;
  white-space: pre-wrap;
}

.clip {
  background: var(--vp-home-hero-name-background);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: var(--vp-home-hero-name-color);
}

.tagline {
  padding-top: 8px;
  max-width: 34rem;
  line-height: 28px;
  font-size: 18px;
  font-weight: 500;
  white-space: pre-wrap;
  color: var(--vp-c-text-2);
}

:global(.VPHero.has-image) .name,
:global(.VPHero.has-image) .text,
:global(.VPHero.has-image) .tagline {
  margin: 0 auto;
}

.uikit-hero-version {
  margin-inline-start: 0.375rem;
  font-size: 0.75rem;
  line-height: 1.25rem;
  vertical-align: super;
  white-space: nowrap;
  -webkit-text-fill-color: var(--doc-nav-active-text);
}

@media (min-width: 640px) {
  .name,
  .text {
    line-height: 56px;
    font-size: 48px;
  }

  .tagline {
    padding-top: 12px;
    line-height: 32px;
    font-size: 20px;
  }
}

@media (min-width: 960px) {
  .name,
  .text {
    line-height: 64px;
    font-size: 56px;
  }

  .tagline {
    line-height: 36px;
    font-size: 24px;
  }

  :global(.VPHero.has-image) .name,
  :global(.VPHero.has-image) .text,
  :global(.VPHero.has-image) .tagline {
    margin: 0;
  }
}
</style>
