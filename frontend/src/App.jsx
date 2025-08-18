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

  return (
    <>
      {/* Login modal */}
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

export default App;