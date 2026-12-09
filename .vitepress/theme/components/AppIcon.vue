<script setup lang="ts">
export type AppIconName = 'terminal' | 'code' | 'component' | 'folder' | 'file' | 'copy' | 'arrow-right' | 'arrow-up-right' | 'layers' | 'mobile' | 'github' | 'package' | 'rocket' | 'message' | 'users' | 'book' | 'check' | 'sparkles' | 'play' | 'palette' | 'moon' | 'video'

defineProps<{
  name: AppIconName
}>()
</script>

<template>
  <svg
    class="app-icon"
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'terminal'">
      <path d="m4 17 6-5-6-5" /><path d="M12 19h8" />
    </template>
    <template v-else-if="name === 'code'">
      <path d="m8 9-4 3 4 3" /><path d="m16 9 4 3-4 3" /><path d="m14 5-4 14" />
    </template>
    <template v-else-if="name === 'component'">
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M17.5 14v7M14 17.5h7" />
    </template>
    <template v-else-if="name === 'folder'">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    </template>
    <template v-else-if="name === 'file'">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h5" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </template>
    <template v-else-if="name === 'arrow-right'">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </template>
    <template v-else-if="name === 'arrow-up-right'">
      <path d="M7 17 17 7M7 7h10v10" />
    </template>
    <template v-else-if="name === 'layers'">
      <path d="m12 2 9 5-9 5-9-5Z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
    </template>
    <template v-else-if="name === 'mobile'">
      <rect x="5" y="2" width="14" height="20" rx="2" /><path d="M10 18h4" />
    </template>
    <template v-else-if="name === 'github'">
      <path d="M15 22v-3.9c.04-1-.35-1.75-.83-2.25 2.75-.3 5.64-1.35 5.64-6.1A4.77 4.77 0 0 0 18.55 6.4 4.45 4.45 0 0 0 18.43 3S17.3 2.65 15 4.3a12.3 12.3 0 0 0-6 0C6.7 2.65 5.57 3 5.57 3a4.45 4.45 0 0 0-.12 3.4 4.77 4.77 0 0 0-1.26 3.35c0 4.74 2.88 5.8 5.63 6.1-.44.4-.82 1.1-.86 2.15C7 19.5 5 20 3 18" /><path d="M9 22v-4" />
    </template>
    <template v-else-if="name === 'package'">
      <path d="m12 3 9 5-9 5-9-5Z" /><path d="m3 8 9 5 9-5v9l-9 5-9-5Z" /><path d="M12 13v9" />
    </template>
    <template v-else-if="name === 'rocket'">
      <path d="M4.5 16.5c-1.5 1.25-2 5-2 5s3.75-.5 5-2c.7-.84.7-2 0-3-1-1-2.16-1-3 0Z" /><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.7 12.7 0 0 1 22 2c0 2.72-.78 7.5-6.05 11a22.4 22.4 0 0 1-3.95 2Z" /><path d="M9 12H4s.55-3.3 2-4c1.62-.78 5 0 5 0M12 15v5s3.3-.55 4-2c.78-1.62 0-5 0-5" /><circle cx="16" cy="8" r="1" />
    </template>
    <template v-else-if="name === 'message'">
      <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 9h8M8 13h5" />
    </template>
    <template v-else-if="name === 'users'">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </template>
    <template v-else-if="name === 'book'">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5Z" /><path d="M4 4.5v15A2.5 2.5 0 0 0 6.5 22H20" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12 4 4L19 6" />
    </template>
    <template v-else-if="name === 'sparkles'">
      <path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5ZM5 16l-.75 2.25L2 19l2.25.75L5 22l.75-2.25L8 19l-2.25-.75ZM19 15l-.75 2.25L16 18l2.25.75L19 21l.75-2.25L22 18l-2.25-.75Z" />
    </template>
    <template v-else-if="name === 'play'">
      <path d="M8 5.5v13a1 1 0 0 0 1.52.86l10.2-6.5a1 1 0 0 0 0-1.72L9.52 4.64A1 1 0 0 0 8 5.5Z" />
    </template>
    <template v-else-if="name === 'palette'">
      <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 2.5-2.5c0-1.5-1.2-2.5-2.5-2.5H12a1.5 1.5 0 0 1 0-3h4a4 4 0 0 0 4-4c0-3.3-3.6-6-8-6Z" />
      <circle cx="7.5" cy="10.5" r="1" /><circle cx="9.5" cy="6.5" r="1" /><circle cx="14.5" cy="6.5" r="1" />
    </template>
    <template v-else-if="name === 'moon'">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </template>
    <template v-else-if="name === 'video'">
      <rect x="2" y="6" width="14" height="12" rx="2.5" /><path d="m16 10 6-3v10l-6-3Z" />
    </template>
  </svg>
</template>
