import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      registerType: 'autoUpdate',
      srcDir: 'src',
      filename: 'custom-sw.js',
      injectManifest: {
        swSrc: './src/custom-sw.js',
        swDest: 'custom-sw.js',
      },
      manifest: {
        name: 'FASTY',
        short_name: 'FASTY',
        description: 'App de pedidos de comida para cafetines universitarios',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/assets/fasty_logo-BL5_-Dqk.png', sizes: '192x192', type: 'image/png' },
          { src: '/assets/fasty_logo-BL5_-Dqk.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});