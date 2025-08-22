// src/App.jsx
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

import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyAe5H2Dac3klW2Y54Ev7v4esREQlx_9xTo",
  authDomain: "fastynic-99ecf.firebaseapp.com",
  projectId: "fastynic-99ecf",
  storageBucket: "fastynic-99ecf.appspot.com",
  messagingSenderId: "62486296595",
  appId: "1:62486296595:web:59e8a30ebb5eb93fd4a7e6",
  measurementId: "G-KBLW29B5W4",
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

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
        element={
          auth.isAuthenticated ? <Navigate to="/dashboard" /> : <Login />
        }
      />

      <Route
        element={
          auth.isAuthenticated ? (
            <ProtectedLayout />
          ) : (
            <Navigate to="/login" />
          )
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
            vapidKey: "VITE_FIREBASE_VAPID_KEY", // 📌 clave pública de Firebase Console
          });
          console.log("✅ Token WebPush:", token);

          // 👉 manda token al backend
          await fetch(`${url}/api/subscription/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id: "cafeteria-admin", // cámbialo según usuario
              cafeteria_id: "cafeteria-x", // cámbialo dinámico si puedes
              fcmToken: token,
              platform: "web",
            }),
          });
        }
      } catch (err) {
        console.error("❌ Error obteniendo token:", err);
      }
    }

    requestPermission();

    // Foreground message handler
    onMessage(messaging, (payload) => {
      console.log("📩 Notificación foreground:", payload);
      new Notification(payload.notification.title, {
        body: payload.notification.body,
        icon: "./Fasty32px.png",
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
