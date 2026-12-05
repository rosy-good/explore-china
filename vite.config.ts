import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { mapPreviewProxy } from './scripts/vite-map-proxy.mjs'

export default defineConfig({
  plugins: [react(), tailwindcss(), mapPreviewProxy()],
  build: { outDir: 'dist/client' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
