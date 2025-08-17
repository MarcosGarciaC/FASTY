import { precacheAndRoute } from 'workbox-precaching'
import { clientsClaim } from 'workbox-core'

const url = import.meta.env.VITE_API_BASE_URL;

self.skipWaiting()
clientsClaim()

// Precaching de los assets generados por Vite
precacheAndRoute(self.__WB_MANIFEST)

// public/custom-sw.js

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "FASTY";
  const options = {
    body: data.body || "Tienes una nueva notificación",
    icon: "/icons/192x192.png", // cambia según tus assets
    badge: "/icons/192x192.png",
    data: data.url || "/"
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data)
  );
});


await fetch(`${url}/api/subscribe`, {
  method: "POST",
  body: JSON.stringify(subscription),
  headers: { "Content-Type": "application/json" },
});

