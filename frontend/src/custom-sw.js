self.addEventListener('install', (event) => {
  console.log('[SW] Instalado');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Activado');
  self.clients.claim();
});

// Escucha push notifications
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'FASTY';
  const options = {
    body: data.body || 'Tienes una nueva notificación',
    icon: '/icons/192x192.png',
    badge: '/icons/192x192.png',
    data: data.url || '/'
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Maneja click en notificación
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      if (clients.openWindow) {
        return clients.openWindow(event.notification.data);
      }
    })
  );
});
