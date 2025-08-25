import React, { useContext, useState, useEffect } from 'react';
import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PlaceOrder = () => {
  const { getTotalCartAmount, orderItems, food_list, url, clearCart, pricePacking } = useContext(StoreContext);
  const navigate = useNavigate();

  const [rating] = useState(Number(localStorage.getItem('orderRating') || 0));
  const [feedback] = useState(localStorage.getItem('orderFeedback') || '');
  const [pickupTime] = useState(new Date(localStorage.getItem('pickupTime') || new Date(Date.now() + 30 * 60 * 1000)));
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // null, 'success', or 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');
  const [orderData, setOrderData] = useState(null);

  const generateConfirmationCode = () => {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    setErrorMessage('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setErrorMessage('Por favor, inicie sesión para realizar un pedido.');
        setStatus('error');
        setLoading(false);
        return;
      }

      const savedOrderData = localStorage.getItem('orderData');
      if (!savedOrderData) {
        setErrorMessage('No se encontraron datos de la orden. Regrese al carrito.');
        setStatus('error');
        setLoading(false);
        return;
      }

      const order = JSON.parse(savedOrderData);
      order.payment_method = 'cash'; // Fijado a efectivo
      order.rating = rating;
      order.feedback = feedback;
      order.pickup_time = pickupTime.toISOString();
      order.confirmation_code = generateConfirmationCode();

      const response = await axios.post(`${url}/api/order`, order, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        setStatus('success');
        setConfirmationCode(order.confirmation_code);
        setOrderData(response.data.data);
        clearCart();
        localStorage.removeItem('orderData');
        localStorage.removeItem('orderFeedback');
        localStorage.removeItem('orderRating');
        localStorage.removeItem('pickupTime');
      } else {
        setErrorMessage('Error al realizar la orden: ' + response.data.message);
        setStatus('error');
      }
    } catch (error) {
      console.error('Error realizando la orden:', error);
      setErrorMessage('Error al realizar la orden. Por favor, intenta de nuevo.');
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'success' && orderData) {
      const timer = setTimeout(() => {
        navigate('/order-confirmation', { state: { order: orderData } });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [status, orderData, navigate]);

  if (loading) {
    return (
      <div className="place-order">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Realizando orden...</p>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="place-order">
        <div className="success-container">
          <div className="success-checkmark">✔</div>
          <p>Orden realizada con éxito! Código: {confirmationCode}</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="place-order">
        <div className="error-message">
          <h2>Error</h2>
          <p>{errorMessage}</p>
          <button onClick={() => setStatus(null)} className="retry-btn">
            Intentar de nuevo
          </button>
        </div>
      </div>
    );
  }

  const savedOrderData = localStorage.getItem('orderData') ? JSON.parse(localStorage.getItem('orderData')) : null;
  const total = savedOrderData ? savedOrderData.total_amount : getTotalCartAmount();

  return (
    <form className="place-order" onSubmit={handleSubmit}>
      <div className="place-order-right">
        <div className="cart-total" translate="no">
          <h2>Total a pagar</h2>
          <div className="cart-total-details-container" translate="no">
            <div className="cart-total-details">
              <p>Subtotal</p>
              <p>
                <span className="currency-symbol" translate="no">&#67;&#36;</span>
                {total.toFixed(2)}
              </p>
            </div>
            {savedOrderData?.order_type === 'out' && (
              <div className="cart-total-details">
                <p>Costo por Empaque</p>
                <p>
                  <span className="currency-symbol" translate="no">&#67;&#36;</span>
                  {pricePacking.toFixed(2)}
                </p>
              </div>
            )}
            <hr />
            <div className="cart-total-details">
              <b>Total</b>
              <b>
                <span className="currency-symbol" translate="no">&#67;&#36;</span>
                {total.toFixed(2)}
              </b>
            </div>
          </div>
          <button type="submit" className="checkout-btn">CONFIRMAR LA ORDEN</button>
        </div>
      </div>
    </form>
  );
};

export default PlaceOrder;