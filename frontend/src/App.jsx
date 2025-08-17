import React, { useState, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';

import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import LoginPopUp from './components/LoginPopUp/LoginPopUp';

import Home from './pages/Home/Home';
import Cart from './pages/Cart/Cart';
import PlaceOrder from './pages/PlaceOrder/PlaceOrder';
import Order from './pages/Order/Order';
import OrderConfirmation from './pages/OrderConfirmation/OrderConfirmation';
import VerifyEmail from './components/VerifyEmail/VerifyEmail';
import ProfileInfo from './components/ProfileInfo/ProfileInfo';
import ForgotPassword from './components/ForgotPassword/ForgotPassword';
import ResetPassword from './components/ResetPassword/ResetPassword';
import CafeteriaDetails from './pages/CafeteriaDetails/CafeteriaDetails';
import AboutUs from './pages/AboutUs/AboutUs';
import ScrollToTop from './context/ScrollToTop';
import FrequentQuestions from './pages/FrequentQuestions/FrequentQuestions';
import TemsOfService from './pages/TemsOfService/TemsOfService';

const App = () => {
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    if (showLogin) {
      document.body.classList.add('login-popup-open');
    } else {
      document.body.classList.remove('login-popup-open');
    }
  }, [showLogin]);

  // 🔔 Registro de Service Worker y Push
  useEffect(() => {
    const registerPush = async () => {
      if ("serviceWorker" in navigator && "PushManager" in window) {
        try {
          const registration = await navigator.serviceWorker.register("/custom-sw.js");
          console.log("✅ SW registrado:", registration);

          // Suscribir al usuario a notificaciones push
          const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY),
          });

          // Enviar suscripción al backend
          await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/subscribe`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(subscription),
          });

          console.log("Usuario suscrito a notificaciones 🚀");
        } catch (err) {
          console.error("❌ Error registrando push:", err); 
        }
      }
    };

    registerPush();
  }, []);

  return (
    <>
      {showLogin && <LoginPopUp setShowLogin={setShowLogin} />}
      <div className="app">
        <Navbar setShowLogin={setShowLogin} />  
        <ScrollToTop/>      
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cafeteria/:cafeteriaId" element={<CafeteriaDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/order" element={<PlaceOrder />} />
          <Route path="/orders" element={<Order />} />
          <Route path="/order-confirmation" element={<OrderConfirmation />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/profile-info" element={<ProfileInfo />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/about-us" element={<AboutUs/>} />
          <Route path="/frequent-questions" element={<FrequentQuestions/>} />
          <Route path="/terms-of-services" element={<TemsOfService/>} />
        </Routes>
      </div>
      <Footer />
    </>
  );
};

// helper para la clave pública VAPID
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default App;
