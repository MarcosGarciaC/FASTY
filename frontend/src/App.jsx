// frontend/src/App.jsx
import React, { useState, useEffect, useContext } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthContext } from './context/AuthContext'; // 👈 Contexto de autenticación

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
import VerificationUser from './pages/VerificationUser/VerificationUser';

const App = () => {
  const [showLogin, setShowLogin] = useState(false);

  // Obtener user desde AuthContext
  const { auth } = useContext(AuthContext);
  const userId = auth?.user?.user_id || auth?.user?.id || null;

  // Manejo del modal login
  useEffect(() => {
    if (showLogin) {
      document.body.classList.add('login-popup-open');
    } else {
      document.body.classList.remove('login-popup-open');
    }
  }, [showLogin]);

  // Registrar Service Worker una sola vez
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('✅ Service Worker registrado:', reg.scope))
        .catch(err => console.error('❌ Error registrando SW:', err));
    }
  }, []);

  // Suscribirse a notificaciones cuando userId esté disponible
  useEffect(() => {
    const registerPush = async () => {
      if (!userId || !('PushManager' in window)) return;

      try {
        const registration = await navigator.serviceWorker.ready;

        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          console.log('❌ Permiso de notificaciones denegado');
          return;
        }

        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY),
        });

        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/subscription/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription, user_id: userId }),
        });

        if (response.ok) {
          console.log('✅ Suscripción enviada al backend');
        } else {
          console.error('❌ Error al enviar suscripción:', response.statusText);
        }
      } catch (err) {
        console.error('❌ Error en push subscription:', err);
      }
    };

    registerPush();
  }, [userId]);

  // Helper para convertir clave VAPID a Uint8Array
  const urlBase64ToUint8Array = (base64String) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  return (
    <>
      {showLogin && <LoginPopUp setShowLogin={setShowLogin} />}

      <div className="app">
        <Navbar setShowLogin={setShowLogin} />
        <ScrollToTop />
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
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/frequent-questions" element={<FrequentQuestions />} />
          <Route path="/terms-of-services" element={<TemsOfService />} />
          <Route path='/verify-user' element={<VerificationUser/>}></Route>
        </Routes>
      </div>

      <Footer />
    </>
  );
};
 
export default App;
