import { precacheAndRoute } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';

const url = self.VITE_API_BASE_URL; // cambiar si usas import.meta.env

self.skipWaiting();
clientsClaim();

// Precaching de los assets generados por Vite
precacheAndRoute(self.__WB_MANIFEST);

// Escucha de notificaciones push
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "FASTY";
  const options = {
    body: data.body || "Tienes una nueva notificación",
    icon: "/icons/192x192.png",
    badge: "/icons/192x192.png",
    data: data.url || "/"
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Manejo del click en la notificación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data));
});
