import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'SCIO Trainer · ABROAD',
        short_name: 'SCIO',
        description: 'Daily practice for Scio NSZ English & GAP',
        theme_color: '#191919',
        background_color: '#F4F3EF',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/audio\//],
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.mp3(\?.*)?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'scio-audio-v2', rangeRequests: true, cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 60 } },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
} as any)
