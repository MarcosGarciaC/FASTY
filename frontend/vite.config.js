import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest', // Cambia a esta estrategia para SW personalizado
      srcDir: 'src', // Carpeta donde está sw.js (ajusta si es necesario)
      filename: 'sw.js', // Nombre de tu archivo SW
      registerType: 'autoUpdate',
      injectManifest: {
        swDest: 'dist/sw.js', // Opcional: destino del SW compilado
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
          {
            src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
});