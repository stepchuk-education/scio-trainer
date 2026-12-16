import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// build stamp shown in Settings: which version is open on a device
const sha = (process.env.CF_PAGES_COMMIT_SHA ?? (() => { try { return execSync('git rev-parse HEAD').toString() } catch { return 'dev' } })()).trim().slice(0, 7)
const stamp = `${sha} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`

export default defineConfig({
  define: { __BUILD__: JSON.stringify(stamp) },
  plugins: [
    // /version.json: the build on the server — the app compares it with its own and offers “Оновити” (src/lib/update.ts)
    { name: 'scio-version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: stamp }) }) } },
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
        // the app page is kept as “/”, not “/index.html”: Cloudflare Pages answers /index.html with a 308 redirect to /,
        // and Safari refuses a page that a service worker serves from a redirect (white screen from the Home Screen icon,
        // and an update that never installs). So: no index.html in the precache, “/” added by hand with this build's stamp.
        globIgnores: ['**/report.html', '**/index.html'],
        additionalManifestEntries: [{ url: '/', revision: stamp }],
        importScripts: ['push-sw.js'], // push notifications: public/push-sw.js
        navigateFallback: '/',
        navigateFallbackDenylist: [/^\/audio\//, /^\/report(\.html)?(\/|$)/, /^\/r\//], // the parents' report is its own page
        runtimeCaching: [
          {
            // word pronunciations: small files, kept as she listens, so cards speak offline too
            urlPattern: /\/audio\/words\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: { cacheName: 'scio-words-v1', cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 1200 } },
          },
          {
            // Radio Static broadcasts: one short file per sentence, kept once heard
            urlPattern: /\/audio\/radio\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: { cacheName: 'scio-radio-v1', rangeRequests: true, cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 900 } },
          },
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
