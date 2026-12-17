import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react'],
          'vendor-db': ['dexie'],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'favicon-32x32.png',
      ],
      manifest: {
        name: 'GrowLedger — Count it. Grow it.',
        short_name: 'GrowLedger',
        description: 'The personal finance ledger that tracks every rupee and grows your wealth — accounts, investments, loans and udhar, all in one place.',
        theme_color: '#0e5138',
        background_color: '#0a0f0c',
        display: 'standalone',
        orientation: 'any',
        scope: './',
        start_url: './',
        categories: ['finance', 'productivity', 'utilities'],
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
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],
        globIgnores: [
          '**/*exceljs*',
          '**/*jspdf*',
          '**/*html2canvas*',
          '**/*purify.es*',
          '**/*index.es*',
          '**/assets/aistudio/**',
          '**/*-{cyrillic,cyrillic-ext,greek,vietnamese,symbols2}-*',
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/version\.json/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('version.json'),
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ url }) =>
              /\/assets\/.*(exceljs|jspdf|html2canvas|purify\.es|index\.es).*\.js$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'lazy-export-chunks',
              expiration: { maxEntries: 15 },
            },
          },
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-cache',
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
    }),
  ]
});
