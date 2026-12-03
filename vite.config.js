import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // The default pools fail to start on newer Node versions (seen on Node 26); this one works everywhere
    pool: 'vmThreads',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
