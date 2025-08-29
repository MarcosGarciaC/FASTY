// public/firebase-messaging-sw.js

// Importar Firebase compat para service worker
importScripts('https://www.gstatic.com/firebasejs/9.6.11/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.6.11/firebase-messaging-compat.js');

// Inicializar Firebase con tu config
firebase.initializeApp({
  apiKey: "AIzaSyAe5H2Dac3klW2Y54Ev7v4esREQlx_9xTo",
  authDomain: "fastynic-99ecf.firebaseapp.com",
  projectId: "fastynic-99ecf",
  storageBucket: "fastynic-99ecf.appspot.com",
  messagingSenderId: "62486296595",
  appId: "1:62486296595:web:59e8a30ebb5eb93fd4a7e6",
  measurementId: "G-KBLW29B5W4"
});

const messaging = firebase.messaging();

// Notificaciones en background
messaging.onBackgroundMessage((payload) => {
  console.log("📩 Notificación background:", payload);

  const notificationTitle = payload.data?.title || payload.notification?.title || "Nueva notificación";
  const notificationOptions = {
    body: payload.data?.body || payload.notification?.body || "",
    icon: payload.data?.icon || "/Fasty32px.png",
    data: payload.data || {},
    requireInteraction: true,
  };

  // Mostrar notificación
  self.registration.showNotification(notificationTitle, notificationOptions);

  // 👉 Enviar mensaje al frontend para que suene
  self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    clients.forEach((client) => {
      client.postMessage({
        type: "PLAY_SOUND",
        sound: payload.data?.sound || "/sounds/alert.mp3", // default si no viene
      });
    });
  });
});

// Manejo del click en la notificación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const clickAction = event.notification.data?.click_action || "/dashboard/orders";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Si ya hay una ventana con la URL, enfócala
      for (const client of clientList) {
        if (client.url.includes(clickAction) && "focus" in client) return client.focus();
      }
      // Si no, abre una nueva ventana
      if (clients.openWindow) return clients.openWindow(clickAction);
    })
  );
});

// Opcional: Log para errores del SW
self.addEventListener("error", (e) => {
  console.error("❌ SW error:", e);
});
