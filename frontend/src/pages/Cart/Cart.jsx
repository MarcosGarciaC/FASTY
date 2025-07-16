import React, { useContext, useState } from 'react';
import './Cart.css';
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import Flatpickr from 'react-flatpickr';
import 'flatpickr/dist/themes/material_blue.css';

const Cart = () => {
  const { cartItems, food_list, removeFromCart, getTotalCartAmount, url } = useContext(StoreContext);
  const navigate = useNavigate();

  // Get user role from localStorage
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
  const userRole = user?.role || null;

  const getDefaultPickupTime = () => {
    const now = new Date();
    const maxPreparationTime = food_list.length > 0
      ? Math.max(
          ...food_list
            .filter((item) => cartItems[item._id] > 0)
            .map((item) => item.preparation_time || 0),
          15
        )
      : 15;
    now.setMinutes(now.getMinutes() + maxPreparationTime + 1);
    now.setSeconds(0);
    now.setMilliseconds(0);
    return now;
  };

  const [pickupTime, setPickupTime] = useState(getDefaultPickupTime());
  const [feedback, setFeedback] = useState('');
  const [rating, setRating] = useState(0);
  const [validationError, setValidationError] = useState('');
  const [promoCode, setPromoCode] = useState('');

  const validatePickupTime = (time) => {
    if (!time) {
      setValidationError('Por favor seleccione una hora de retiro');
      return false;
    }
    const selectedTime = new Date(time).getTime();
    const now = new Date();
    const maxPreparationTime = food_list.length > 0
      ? Math.max(
          ...food_list
            .filter((item) => cartItems[item._id] > 0)
            .map((item) => item.preparation_time || 0),
          15
        )
      : 15;
    now.setMinutes(now.getMinutes() + maxPreparationTime);
    if (selectedTime <= now.getTime()) {
      setValidationError(`La hora de retiro debe ser al menos ${maxPreparationTime} minutos desde ahora`);
      return false;
    }
    setValidationError('');
    return true;
  };

  const getDiscountedPrice = (item) => {
    // Check if discount is available, percentage is valid, and user's role is in public_discount_goal
    if (
      item.is_discount_available &&
      typeof item.discount_percentage === 'number' &&
      item.discount_percentage > 0 &&
      item.discount_percentage <= 100 &&
      Array.isArray(item.public_discount_goal) &&
      userRole &&
      item.public_discount_goal.includes(userRole)
    ) {
      return item.price * (1 - item.discount_percentage / 100);
    }
    return item.price;
  };

  const handleProceedToCheckout = () => {
    if (!validatePickupTime(pickupTime)) {
      return;
    }
    localStorage.setItem('orderFeedback', feedback);
    localStorage.setItem('orderRating', rating.toString());
    localStorage.setItem('pickupTime', pickupTime.toISOString());
    navigate('/order');
  };

  const handleApplyPromoCode = () => {
    if (promoCode) {
      alert(`Código de promoción "${promoCode}" aplicado (funcionalidad pendiente)`);
    } else {
      alert('Por favor ingrese un código de promoción');
    }
  };

  const subtotal = getTotalCartAmount();
  const deliveryFee = 2;
  const total = subtotal + deliveryFee;

  return (
    <div className='cart'>
      <div className='cart-container'>
        <div className='cart-items'>
          <div className="cart-items-title">
            <p></p>
            <p>Nombre</p>
            <p>Precio</p>
            <p>Cantidad</p>
            <p>Total</p>
            <p>Remover</p>
          </div>
          <hr />
          <div className="cart-items-list">
            {food_list.map((item) => {
              if (cartItems[item._id] > 0) {
                const discountedPrice = getDiscountedPrice(item);
                const isDiscountApplied = discountedPrice < item.price;
                return (
                  <div key={item._id} className='cart-items-item'>
                    {item.image ? (
                      <img src={item.image} alt={item.name} className='cart-item-image' />
                    ) : (
                      <p className='no-image'>No image available</p>
                    )}
                    <p>{item.name}</p>
                    <p>
                      {isDiscountApplied ? (
                        <>
                          <span style={{ textDecoration: 'line-through', color: '#888', marginRight: '8px' }}>
                            C${item.price.toFixed(2)}
                          </span>
                          <span style={{ color: '#ff0000' }}>
                            C${discountedPrice.toFixed(2)}
                          </span>
                        </>
                      ) : (
                        <span>C${item.price.toFixed(2)}</span>
                      )}
                    </p>
                    <p>{cartItems[item._id]}</p>
                    <p>C${(discountedPrice * cartItems[item._id]).toFixed(2)}</p>
                    <p onClick={() => removeFromCart(item._id)} className='cross'>×</p>
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>

        <div className='cart-bottom'>
          <div className="cart-total">
            <h2>Total del carrito</h2>
            <div className="cart-total-details-container">
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p>C${subtotal.toFixed(2)}</p>
              </div>
              <hr />
              <div className="cart-total-details">
                <p>Precio de pre orden</p>
                <p>C${subtotal === 0 ? 0 : deliveryFee.toFixed(2)}</p>
              </div>
              <hr />
              <div className="cart-total-details">
                <b>Total</b>
                <b>C${(subtotal === 0 ? 0 : total).toFixed(2)}</b>
              </div>
            </div>

            <div className="additional-fields">
              <div className="pickup-time">
                <label htmlFor="pickupTime">Hora de retiro:</label>
                <Flatpickr
                  options={{
                    enableTime: true,
                    noCalendar: true,
                    dateFormat: 'h:i K',
                    time_24hr: false,
                    minuteIncrement: 1,
                    defaultDate: getDefaultPickupTime(),
                  }}
                  value={pickupTime}
                  onChange={(selectedDates) => {
                    if (selectedDates[0]) {
                      const now = new Date();
                      const selectedTime = selectedDates[0];
                      const combinedDate = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate(),
                        selectedTime.getHours(),
                        selectedTime.getMinutes()
                      );
                      setPickupTime(combinedDate);
                      validatePickupTime(combinedDate.toISOString());
                    }
                  }}
                />
                {validationError && (
                  <p className="error-message" style={{ color: 'red', fontSize: '0.8rem' }}>
                    {validationError}
                  </p>
                )}
                <p className="time-note" style={{ fontSize: '0.8rem', color: '#555' }}>
                  Por favor seleccione un tiempo de al menos 15 minutos desde ahora
                </p>
              </div>

              <div className="rating-feedback">
                <div className="rating">
                  <label>Rating (optional):</label>
                  <div className="stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={star <= rating ? 'filled' : ''}
                        onClick={() => setRating(star)}
                        style={{
                          cursor: 'pointer',
                          fontSize: '1.5rem',
                          color: star <= rating ? '#ffb700' : '#ccc'
                        }}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>

                <div className="feedback">
                  <label htmlFor="feedback">Notas para el producto (optional):</label>
                  <textarea
                    id="feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Escribe tus notas especiales para el producto..."
                    rows="3"
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #ddd',
                      borderRadius: '4px'
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleProceedToCheckout}
              className='checkout-btn'
              disabled={subtotal === 0 || !!validationError}
              style={{
                backgroundColor: subtotal === 0 || !!validationError ? '#ccc' : '#ffb700',
                cursor: subtotal === 0 || !!validationError ? 'not-allowed' : 'pointer'
              }}
            >
              PROCEDER A CHECKOUT
            </button>
          </div>

          <div className="cart-promocode">
            <p className='promo-text'>Si tienes un código de promoción ponlo aqui!</p>
            <div className="cart-promocode-input">
              <input
                type='text'
                placeholder='Código de promo'
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '4px 0 0 4px',
                  width: '70%'
                }}
              />
              <button
                className='promo-btn'
                onClick={handleApplyPromoCode}
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#ffb700',
                  border: 'none',
                  borderRadius: '0 4px 4px 0',
                  cursor: 'pointer'
                }}
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;