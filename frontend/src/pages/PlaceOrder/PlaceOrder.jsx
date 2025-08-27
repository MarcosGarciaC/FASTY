import React, { useContext, useState, useEffect } from 'react';
import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PlaceOrder = () => {
  const { getTotalCartAmount, orderItems, food_list, url, clearCart } = useContext(StoreContext);
  const preorderFee = 0; // Tarifa fija de pre-orden
  const deliveryFee = localStorage.getItem('deliveryType') === 'out' ? 0 : 0; // Delivery fee based on deliveryType
  const orderType = localStorage.getItem('deliveryType');
  const navigate = useNavigate();

  const [rating] = useState(Number(localStorage.getItem('orderRating') || 0));
  const [feedback] = useState(localStorage.getItem('orderFeedback') || '');
  const [pickupTime] = useState(localStorage.getItem('pickupTime') || '');
  const [formData, setFormData] = useState({
    paymentMethod: 'cash',
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // null, 'success', or 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');
  const [orderData, setOrderData] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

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

      if (orderItems.length === 0) {
        setErrorMessage('Tu carrito está vacío');
        setStatus('error');
        setLoading(false);
        return;
      }

      const user_id = localStorage.getItem('user_id');
      if (!user_id) {
        setErrorMessage('Información de usuario incompleta. Por favor, inicie sesión nuevamente.');
        setStatus('error');
        setLoading(false);
        return;
      }

      const deliveryType = localStorage.getItem('deliveryType');
      if (!deliveryType) {
        setErrorMessage('Por favor, seleccione un tipo de entrega (en local o para llevar).');
        setStatus('error');
        setLoading(false);
        return;
      }

      const items = orderItems.map((item) => {
  const foodItem = food_list.find((food) => food._id === item.food_id);
  return {
    food_id: item.food_id,
    quantity: item.quantity,
    price: foodItem.price,
    special_instructions: feedback || '',
    bastimento: item.bastimento || null,
    additional_price: item.additional_price || 0,
    selected_extras: Array.isArray(item.selectedExtras) ? item.selectedExtras.map(extra => ({
      name: extra.name,
      price: extra.price
    })) : []
  };
});

      const cafeteria_id = orderItems[0]?.cafeteria_id;
      if (!cafeteria_id) {
        setErrorMessage('Ninguna cafetería seleccionada');
        setStatus('error');
        setLoading(false);
        return;
      }

      const newConfirmationCode = generateConfirmationCode();
      const order = {
        user_id,
        cafeteria_id,
        items,
        total_amount: getTotalCartAmount() + (getTotalCartAmount() > 0 ? (preorderFee + deliveryFee) : 0),
        pickup_time: new Date(pickupTime) || new Date(Date.now() + 30 * 60 * 1000),
        payment_method: formData.paymentMethod,
        order_type: orderType,
        confirmation_code: newConfirmationCode,
        rating,
        feedback,
      };

      const response = await axios.post(`${url}/api/order/create`, order, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        setStatus('success');
        setConfirmationCode(newConfirmationCode);
        setOrderData(response.data.data);
        clearCart();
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
                {getTotalCartAmount().toFixed(2)}
              </p>
            </div>
            {/*<div className="cart-total-details">
              <p>Tarifa de entrega</p>
              <p><span className="currency-symbol" translate="no">&#67;&#36;</span>{deliveryFee.toFixed(2)}</p>
            </div>
            <div className="cart-total-details">
              <p>Tarifa de preorden</p>
              <p><span className="currency-symbol" translate="no">&#67;&#36;</span>{getTotalCartAmount() === 0 ? 0 : preorderFee.toFixed(2)}</p>
            </div>*/}
            <hr />
            <div className="cart-total-details">
              <b>Total</b>
              <b>
                <span className="currency-symbol" translate="no">&#67;&#36;</span>
                {(getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + preorderFee + deliveryFee).toFixed(2)}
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