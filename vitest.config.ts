import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      // Alias @/ → client/ (même convention que vite.config.ts)
      '@': path.resolve(__dirname, './client'),
    },
  },
  test: {
    environment: 'node',
    include: ['client/**/*.test.ts'],
  },
})
