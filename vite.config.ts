import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// HTTPS + host: true so the iPad can open the dev server over the LAN
// (https://<din-mac-ip>:5173). Accept the self-signed certificate once in Safari.
export default defineConfig({
  plugins: [
    react(),
    basicSsl(),
    VitePWA({
      // 'prompt' = never reload on our own; the app applies updates at a safe moment
      // (in the gallery, after saving) — see usePwaUpdate.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Målarbok',
        short_name: 'Målarbok',
        description: 'Målarbilder för barn – måla med Apple Pencil',
        lang: 'sv',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f6efe6',
        theme_color: '#f6efe6',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the app shell and every coloring page, so all of it works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { host: true },
})
