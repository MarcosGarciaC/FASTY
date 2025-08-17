// SW básico con soporte para notificaciones push
self.addEventListener('install', (event) => {
  console.log('✅ Service Worker instalado');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('✅ Service Worker activado');
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Puedes agregar caching aquí si quieres
  // event.respondWith(fetch(event.request));
});

// Push notifications
self.addEventListener('push', (event) => {
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icons/192.png',
    badge: '/icons/192.png'
  };
  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/') // Puedes redirigir a una URL específica
  );
});
   