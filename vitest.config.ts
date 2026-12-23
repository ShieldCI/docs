import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['__tests__/**/*.test.ts'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['.vitepress/theme/**/*.{ts,vue}', '.vitepress/seo.ts', '.vitepress/context7.ts'],
      thresholds: { 100: true },
    },
  },
})
