<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'
import { MotionConfig, motion, useReducedMotion } from 'motion-v'
import AppIcon from '../AppIcon.vue'
import HomeCodeShowcase from './HomeCodeShowcase.vue'
import HomeSectionHeading from './HomeSectionHeading.vue'
import { copyText } from './copy-text'
import { callkitHomeShowcase, uniappHomeShowcase, vueHomeShowcase } from './product-code-examples'
import { productHomeCopy, type ProductHomeKey } from './product-home-content'

const props = defineProps<{
  product: ProductHomeKey
}>()

const { frontmatter } = useData()
const shouldReduceMotion = useReducedMotion()
const copyStatus = ref('')

const content = computed(() => productHomeCopy[props.product])
const productLabel = computed(() => {
  if (props.product === 'uniapp') return 'uniApp UIKit'
  if (props.product === 'callkit') return 'Easemob CallKit'
  return 'Easemob UIKit'
})
const showcase = computed(() => {
  if (props.product === 'uniapp') return uniappHomeShowcase
  if (props.product === 'callkit') return callkitHomeShowcase
  return vueHomeShowcase
})
const hero = computed(() => frontmatter.value.hero ?? {})
const actions = computed(() => (
  Array.isArray(hero.value.actions) ? hero.value.actions : []
))
const features = computed(() => {
  const list = Array.isArray(frontmatter.value.features) ? frontmatter.value.features : []
  return list.map((feature: { title?: string, details?: string }, index: number) => ({
    title: feature.title ?? '',
    details: feature.details ?? '',
    icon: content.value.featureIcons[index] ?? 'component',
  }))
})
const version = computed(() => {
  const raw = props.product === 'uniapp'
    ? import.meta.env.EASEMOB_UIKIT_UNIAPP_VERSION
    : props.product === 'callkit'
      ? import.meta.env.EASEMOB_UIKIT_CALLKIT_VERSION
      : import.meta.env.EASEMOB_UIKIT_VERSION
  return raw ? `v${raw}` : ''
})

async function copyInstallCommand() {
  copyStatus.value = await copyText(content.value.installCommand) ? '安装命令已复制' : '复制失败，请手动选择命令'
}
</script>

<template>
  <MotionConfig reduced-motion="user">
    <main id="doc-content" class="product-home-page" :class="`product-home-page--${product}`">
      <section class="home-hero product-hero" :aria-label="`${hero.name || productLabel} 首页`">
        <div class="home-hero__ambient" aria-hidden="true" />
        <div class="home-container home-hero__container">
          <div class="home-hero__content">
            <div class="home-hero__badge">
              <AppIcon name="sparkles" />
              <span>{{ content.badge }}</span>
              <span v-if="version" class="product-hero__version">{{ version }}</span>
            </div>
            <h1 class="product-hero__title">
              {{ hero.name || productLabel }}
              <span class="product-hero__text">{{ hero.text }}</span>
            </h1>
            <p v-if="hero.tagline" class="home-hero__description">
              {{ hero.tagline }}
            </p>
            <div v-if="actions.length" class="home-hero__actions">
              <motion.a
                v-for="(action, index) in actions"
                :key="`${action.text}-${action.link}`"
                class="home-button"
                :class="action.theme === 'brand' || index === 0 ? 'home-button--primary' : 'home-button--secondary'"
                :href="action.link"
                :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
                :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
              >
                <span>{{ action.text }}</span>
                <AppIcon :name="action.theme === 'brand' || index === 0 ? 'arrow-right' : 'arrow-up-right'" />
              </motion.a>
            </div>
            <div class="home-hero__install">
              <AppIcon name="terminal" />
              <code tabindex="0" aria-label="安装命令，可横向滚动">{{ content.installCommand }}</code>
              <button type="button" aria-label="复制安装命令" @click="copyInstallCommand">
                <AppIcon name="copy" />
              </button>
              <span class="home-hero__copy-status" role="status" aria-live="polite">{{ copyStatus }}</span>
            </div>
            <ul class="home-hero__signals" :aria-label="`${hero.name || productLabel} 支持范围`">
              <li v-for="signal in content.signals" :key="signal">
                <AppIcon name="check" />{{ signal }}
              </li>
            </ul>
          </div>
          <div class="home-hero__visual">
            <HomeCodeShowcase v-bind="showcase" />
          </div>
        </div>
      </section>

      <section
        v-if="features.length"
        class="home-section product-capabilities"
        aria-labelledby="product-capabilities-title"
      >
        <div class="home-container">
          <HomeSectionHeading
            id="product-capabilities-title"
            :eyebrow="content.capabilities.eyebrow"
            :title="content.capabilities.title"
            :description="content.capabilities.description"
          />
          <div class="product-capabilities__grid">
            <article
              v-for="(feature, index) in features"
              :key="feature.title"
              class="product-capability home-reveal"
            >
              <div class="product-capability__topline">
                <span class="home-icon-box">
                  <AppIcon :name="feature.icon" />
                </span>
                <span class="product-capability__index">{{ String(index + 1).padStart(2, '0') }}</span>
              </div>
              <h3>{{ feature.title }}</h3>
              <p>{{ feature.details }}</p>
            </article>
          </div>
        </div>
      </section>

      <section class="product-docs" aria-label="文档正文">
        <div class="home-container">
          <p class="home-eyebrow">{{ content.docsEyebrow }}</p>
          <div class="vp-doc product-docs__prose">
            <Content />
          </div>
        </div>
      </section>

      <section class="home-section home-community product-cta" aria-labelledby="product-cta-title">
        <div class="home-container">
          <div class="home-community__panel home-reveal">
            <div class="home-community__icon" aria-hidden="true">
              <AppIcon name="rocket" />
            </div>
            <p class="home-eyebrow">{{ content.cta.eyebrow }}</p>
            <h2 id="product-cta-title">{{ content.cta.title }}</h2>
            <p class="home-community__description">{{ content.cta.description }}</p>
            <div class="home-community__actions">
              <motion.a
                class="home-button home-button--primary"
                :href="content.cta.primary.link"
                :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
                :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
              >
                <span>{{ content.cta.primary.text }}</span>
                <AppIcon name="arrow-right" />
              </motion.a>
              <motion.a
                class="home-button home-button--secondary"
                :href="content.cta.secondary.link"
                target="_blank"
                rel="noopener noreferrer"
                :whileHover="{ y: shouldReduceMotion ? 0 : -2 }"
                :whilePress="{ scale: shouldReduceMotion ? 1 : 0.98 }"
              >
                <AppIcon name="github" />
                <span>{{ content.cta.secondary.text }}</span>
                <AppIcon name="arrow-up-right" />
              </motion.a>
            </div>
          </div>
        </div>
      </section>
    </main>
  </MotionConfig>
</template>
