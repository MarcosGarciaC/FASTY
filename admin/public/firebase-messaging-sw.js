importScripts("https://www.gstatic.com/firebasejs/9.6.11/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.6.11/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAe5H2Dac3klW2Y54Ev7v4esREQlx_9xTo",
  authDomain: "fastynic-99ecf.firebaseapp.com",
  projectId: "fastynic-99ecf",
  storageBucket: "fastynic-99ecf.firebasestorage.app",
  messagingSenderId: "62486296595",
  appId: "1:62486296595:web:59e8a30ebb5eb93fd4a7e6",
  measurementId: "G-KBLW29B5W4"
});

const messaging = firebase.messaging();

// Manejar notificaciones en segundo plano
messaging.onBackgroundMessage((payload) => {
  console.log("📩 Recibida notificación en background:", payload);

  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body,
    icon: "./Fasty32px.png" // cambia por el ícono de tu app
  });
});
