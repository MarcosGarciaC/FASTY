// public/firebase-messaging-sw.js

// Importar Firebase compat (para Service Worker)
importScripts('https://www.gstatic.com/firebasejs/9.6.11/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.6.11/firebase-messaging-compat.js');

// Inicializar Firebase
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

// Manejar notificaciones en background
messaging.onBackgroundMessage((payload) => {
  console.log("📩 Notificación background:", payload);

  const notificationTitle = payload.data?.title || payload.notification?.title || "Nueva notificación";
  const notificationOptions = {
    body: payload.data?.body || payload.notification?.body || "",
    icon: payload.data?.icon || "/Fasty32px.png",
    data: payload.data || {}, // para click_action
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Manejo del click en la notificación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const clickAction = event.notification.data?.click_action || "https://fastynic.com/dashboard/orders";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === clickAction && "focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(clickAction);
    })
  );
});
