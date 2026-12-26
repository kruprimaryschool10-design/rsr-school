import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const rawBase = process.env.VITE_BASE_PATH || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

// https://vitejs.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true
      },
      includeAssets: ['logo.png', 'pwa-192x192.png', 'pwa-512x512.png', 'teacher-theany.png'],
      manifest: {
        id: base,
        name: 'R.S.R General Education School System',
        short_name: 'RSR School',
        description: 'ប្រព័ន្ធគ្រប់គ្រង សាលាចំណេះទូទៅ អ.អេស.អ - R.S.R General Education School System',
        lang: 'km',
        start_url: base,
        scope: base,
        theme_color: '#053463',
        background_color: '#f4f7fb',
        display: 'standalone',
        orientation: 'any',
        categories: ['education', 'productivity'],
        icons: [
          {
            src: `${base}pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: `${base}pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: `${base}pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
});
