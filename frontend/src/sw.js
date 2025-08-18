// Importa Workbox si necesitas caching avanzado (opcional, pero recomendado para PWA)
import { precacheAndRoute } from 'workbox-precaching';

// Precachea los assets del manifest inyectado por Vite
precacheAndRoute(self.__WB_MANIFEST || []); // Esto se inyecta automáticamente

self.addEventListener('install', (event) => {
  console.log('✅ Service Worker instalado');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker activado');
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Puedes agregar caching aquí si lo necesitas, e.g., con Workbox
  // Por ahora, vacío está bien para notificaciones puras
});

self.addEventListener('push', (event) => {
  let data = { title: 'FASTY', body: 'Nueva notificación' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (error) {
      console.error('Error parsing push data:', error);
      data.body = event.data.text(); // Fallback a texto plano
    }
  }
  const options = {
    body: data.body,
    icon: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',
    badge: 'https://fastynic.com/assets/fasty_logo-BL5_-Dqk.png',
    data: { url: data.url || '/' } // Agrega URL opcional para clic
  };
  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data.url || '/';
  event.waitUntil(clients.openWindow(url));
});