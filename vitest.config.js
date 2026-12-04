import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// Test settings live here, not in vite.config.js, so `npm run dev` and `npm run build`
// never need the test tool installed.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // The default pools fail to start on newer Node versions (seen on Node 26); this one works everywhere
      pool: 'vmThreads',
      include: ['src/**/*.test.{js,jsx}'],
    },
  }),
)
