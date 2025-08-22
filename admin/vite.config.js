import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
VitePWA({
  registerType: 'autoUpdate',
  srcDir: 'public',   // 👈 asegúrate que copie desde /public
  filename: 'firebase-messaging-sw.js', // 👈 que el SW quede en raíz
  includeAssets: ['Fasty32px.png'],     // tu ícono
  manifest: {
    name: 'FASTY admin',
    short_name: 'FASTY adm',
    description: 'Aplicación para cafetines FASTY',
    theme_color: '#100E09',
    background_color: '#100E09',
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
})
