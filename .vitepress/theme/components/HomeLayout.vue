<script setup lang="ts">
// Replaces the default theme's VPHome through the alias in .vitepress/config.ts.
// VitePress renders a <main> landmark on doc pages but not on the home layout.
import VPHome from 'vitepress/dist/client/theme-default/components/VPHome.vue'
</script>

<template>
  <main>
    <VPHome>
      <template v-for="(_, name) in $slots" :key="name" #[name]>
        <slot :name="name" />
      </template>
    </VPHome>
  </main>
</template>
