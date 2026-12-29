import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { rooms } from './server/rooms.ts'
import express from 'express'

export default defineConfig(({ mode }) => ({
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/*.sqlite*',
        '**/.wrangler/**',
        '**/.dev.vars*',
        '**/native-build/**',
        '**/legacy/**',
      ],
    },
  },
  plugins: [
    react(),
    {
      name: 'local-rooms',
      configureServer(server) {
        const service = rooms(':memory:')
        server.middlewares.use('/api', express().use(service.api))
        server.httpServer?.once('close', service.close)
      },
    },
    VitePWA({
      disable: mode === 'native',
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'mark.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,webp,svg}'],
        // The 200-odd story pictures are fetched when they are needed and then kept.
        globIgnores: ['stories/**'],
        runtimeCaching: [{ urlPattern: /\/stories\/.*\.webp$/, handler: 'CacheFirst',
          options: { cacheName: 'stories', expiration: { maxEntries: 260 }, cacheableResponse: { statuses: [200] } } }],
        navigateFallbackDenylist: [/^\/api\//, /^\/health$/],
      },
      manifest: {
        name: 'Red Pill',
        short_name: 'Red Pill',
        description: 'Escape the Matrix, run real businesses and pay for your dream.',
        theme_color: '#39273a',
        background_color: '#39273a',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
}))
