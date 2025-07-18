import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar/Navbar';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home/Home';
import Cart from './pages/Cart/Cart';
import PlaceOrder from './pages/PlaceOrder/PlaceOrder';
import Footer from './components/Footer/Footer';
import LoginPopUp from './components/LoginPopUp/LoginPopUp';
import Order from './pages/Order/Order';
import OrderConfirmation from './pages/OrderConfirmation/OrderConfirmation';
import VerifyEmail from './components/VerifyEmail/VerifyEmail';
import ProfileInfo from './components/ProfileInfo/ProfileInfo';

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
      {showLogin ? <LoginPopUp setShowLogin={setShowLogin} /> : <></>}
      <div className="app">
        <Navbar setShowLogin={setShowLogin} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/order" element={<PlaceOrder />} />
          <Route path="/orders" element={<Order />} />
          <Route path="/order-confirmation" element={<OrderConfirmation />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/profile-info" element={<ProfileInfo />} />
        </Routes>
      </div>
      <Footer />
    </>
  );
};

export default App;