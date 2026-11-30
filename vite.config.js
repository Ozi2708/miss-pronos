import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        id: '/',
        name: 'Miss Pronos',
        short_name: 'Miss Pronos',
        description: 'Pronos et live de Miss France 2027 entre amis.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B1230',
        theme_color: '#0B1230',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/photos\//, /\.mp4$/],
        globPatterns: ['**/*.{js,css,html,png,woff2}', 'icon.svg', 'photos/*.jpg', 'intro-poster.jpg'],
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/, handler: 'CacheFirst', options: { cacheName: 'polices', expiration: { maxEntries: 30, maxAgeSeconds: 31536000 } } },
          // Photos en maillot (fiches et duels) : gardées après la première vue, pas téléchargées d'office.
          { urlPattern: /\/photos\/maillot\/.*\.jpg$/, handler: 'CacheFirst', options: { cacheName: 'maillots', expiration: { maxEntries: 70, maxAgeSeconds: 2592000 } } },
          { urlPattern: /\/storage\/v1\/object\/public\/avatars\/.*/, handler: 'StaleWhileRevalidate', options: { cacheName: 'avatars', expiration: { maxEntries: 60, maxAgeSeconds: 2592000 } } },
        ],
      },
    }),
  ],
});
