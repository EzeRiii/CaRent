import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Libraries go in their own files. They change far less often than our code, so after a
// deploy browsers keep the cached copies and only download the app code that changed.
const vendorGroups = [
  { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 30 },
  // Storage is left out on purpose: it loads only when someone uploads or opens a file.
  { name: 'firebase', test: /node_modules[\\/](@firebase[\\/](?!storage)|firebase[\\/](?!storage)|idb[\\/]|tslib[\\/])/, priority: 20 },
  { name: 'icons', test: /node_modules[\\/]react-icons[\\/]/, priority: 10 },
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // The Firebase file (Firestore + Auth) is ~570 kB on its own and is cached between deploys.
    // Warn only if something grows past that.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: { groups: vendorGroups },
      },
    },
  },
})
