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
      },
    }),
  ],
});
