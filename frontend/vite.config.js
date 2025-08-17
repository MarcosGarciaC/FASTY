import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',        // donde estará tu custom-sw.js
      filename: 'custom-sw.js',
      registerType: 'autoUpdate',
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
            src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',  // mejor ponerlos en public/
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      injectManifest: {
        swSrc: 'src/custom-sw.js',   // 👈 obligatorio para injectManifest
        swDest: 'custom-sw.js',
      }
    })
  ]
})
