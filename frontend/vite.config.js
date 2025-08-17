import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      registerType: 'autoUpdate',
      srcDir: 'src',                // Carpeta donde estará el service worker fuente
      filename: 'custom-sw.js',     // Nombre final en dist/
      injectManifest: {
        swSrc: './src/custom-sw.js',  // Archivo fuente obligatorio
        swDest: 'custom-sw.js',     // Archivo generado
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
          { src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png', sizes: '192x192', type: 'image/png' },
          { src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ]
});
