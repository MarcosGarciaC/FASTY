import React, { useEffect, useContext } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import Add from "./pages/Add/Add";
import List from "./pages/List/List";
import Orders from "./pages/Orders/Orders";
import Login from "./pages/Login/Login";
import Profile from "./pages/Profile/Profile";
import Coworkers from "./pages/Co-workers/Coworkers";
import Promo from "./pages/Promo/Promo";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider, AuthContext } from "./Context/AuthContext";

import { messaging } from "./firebase"; // 👈 import centralizado
import { getToken, onMessage } from "firebase/messaging";

const url = import.meta.env.VITE_API_BASE_URL;

const ProtectedLayout = () => (
  <>
    <Navbar />
    <hr />
    <div className="app-content">
      <Sidebar />
      <Outlet />
    </div>
  </>
);

const AppRoutes = () => {
  const { auth } = useContext(AuthContext);

  return (
    <Routes>
      <Route
        path="/login"
        element={auth.isAuthenticated ? <Navigate to="/dashboard" /> : <Login />}
      />
      <Route
        element={
          auth.isAuthenticated ? <ProtectedLayout /> : <Navigate to="/login" />
        }
      >
        <Route path="/add" element={<Add url={url} />} />
        <Route path="/list" element={<List url={url} />} />
        <Route path="/orders" element={<Orders url={url} />} />
        <Route path="/dashboard" element={<Navigate to="/list" />} />
        <Route path="/" element={<Navigate to="/list" />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/coworkers" element={<Coworkers />} />
        <Route path="/promos" element={<Promo />} />
      </Route>
      <Route
        path="*"
        element={
          auth.isAuthenticated ? (
            <Navigate to="/list" />
          ) : (
            <Navigate to="/login" />
          )
        }
      />
    </Routes>
  );
};

function App() {
useEffect(() => {
  async function requestPermission() {
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        const token = await getToken(messaging, {
          vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
        });
        console.log("✅ Token WebPush:", token);
      }
    } catch (err) {
      console.error("❌ Error obteniendo token:", err);
    }
  }

  requestPermission();

  // Registrar SW en producción (Netlify)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js')
      .then((registration) => {
        console.log('Service Worker registrado:', registration);
        messaging.useServiceWorker(registration); // para compatibilidad
      })
      .catch(console.error);
  }

  // Foreground notifications
  onMessage(messaging, (payload) => {
    console.log("📩 Notificación foreground:", payload);

    const title = payload.data?.title || payload.notification?.title || "Notificación";
    const body = payload.data?.body || payload.notification?.body || "";

    navigator.serviceWorker.ready.then((registration) => {
      registration.showNotification(title, {
        body,
        icon: "/Fasty32px.png",
      });
    });
  });

}, []);

  return (
    <AuthProvider>
      <div>
        <ToastContainer />
        <AppRoutes />
      </div>
    </AuthProvider>
  );
}

export default App;
