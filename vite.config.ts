import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative assets keep the static build portable: GitHub Pages can host it
  // at either / or /<repository-name>/ without a repository-specific edit.
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
})
