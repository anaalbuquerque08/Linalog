import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // O Spotify só aceita 127.0.0.1 (não "localhost") como retorno no computador.
  server: { host: '127.0.0.1' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icone.svg'],
      manifest: {
        name: 'Linalog',
        short_name: 'Linalog',
        description: 'Planner e diário pessoal',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '/',
        theme_color: '#faf5ef',
        background_color: '#faf5ef',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}', 'assets/*.png'],
        // Só o alfabeto latino é necessário em português.
        globIgnores: ['**/*cyrillic*', '**/*greek*', '**/*vietnamese*', '**/*math*', '**/*symbols*'],
        // Capas e fotos vistas uma vez ficam no aparelho e abrem na hora.
        runtimeCaching: [{
          urlPattern: /^https:\/\/image\.tmdb\.org\//,
          handler: 'CacheFirst',
          options: {
            cacheName: 'imagens-tmdb',
            // Com CORS a resposta não é "opaca", que ocuparia muito mais espaço no aparelho.
            // 'reload' ignora uma cópia antiga no cache do Safari, guardada sem CORS, que quebrava algumas imagens.
            fetchOptions: { mode: 'cors', credentials: 'omit', cache: 'reload' },
            cacheableResponse: { statuses: [200] },
            expiration: { maxEntries: 600, maxAgeSeconds: 30 * 24 * 3600, purgeOnQuotaError: true },
          },
        }],
      },
    }),
  ],
});
