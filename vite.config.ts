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
      includeAssets: ['apple-touch-icon.png', 'land.svg', 'mark.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,webp,svg}'],
        navigateFallbackDenylist: [/^\/api\//, /^\/health$/],
      },
      manifest: {
        name: 'Red Pill',
        short_name: 'Red Pill',
        description: 'Get out of the loop, run real businesses and pay for your dream.',
        theme_color: '#2f55b4',
        background_color: '#2f55b4',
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
