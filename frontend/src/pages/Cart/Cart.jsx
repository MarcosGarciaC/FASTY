import React, { useContext, useState, useEffect } from 'react';
import './Cart.css';
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import Flatpickr from 'react-flatpickr';
import 'flatpickr/dist/themes/material_blue.css';

const API_URL = import.meta.env.VITE_API_BASE_URL;

const Cart = () => {
  const { cartItems, food_list, removeFromCart, getTotalCartAmount, addToCart, pricePacking } = useContext(StoreContext);
  const navigate = useNavigate();

  const [currentCafeteria, setCurrentCafeteria] = useState(() => {
    return localStorage.getItem('currentCafeteria') || null;
  });

  const [deliveryType, setDeliveryType] = useState(() => {
    return localStorage.getItem('deliveryType') || null;
  });
  const [cafeteriaDeliveryType, setCafeteriaDeliveryType] = useState(null);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);

  useEffect(() => {
    const fetchCafeteria = async () => {
      if (currentCafeteria) {
        try {
          const res = await fetch(`${API_URL}/api/cafetin/${currentCafeteria}`);
          const data = await res.json();
          if (data.success && data.data) {
            const deliveryTypeFromCafeteria = data.data.delivery_type || 'all';
            setCafeteriaDeliveryType(deliveryTypeFromCafeteria);
            if (deliveryTypeFromCafeteria !== 'all') {
              setDeliveryType(deliveryTypeFromCafeteria);
              setShowDeliveryModal(false);
            } else {
              setShowDeliveryModal(true);
            }
          } else {
            setShowDeliveryModal(true);
          }
        } catch (err) {
          setCafeteriaDeliveryType(null);
          setShowDeliveryModal(true);
        }
      }
    };
    fetchCafeteria();
  }, [currentCafeteria]);

  useEffect(() => {
    if (showDeliveryModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [showDeliveryModal]);

  useEffect(() => {
    if (currentCafeteria) {
      localStorage.setItem('currentCafeteria', currentCafeteria);
    } else {
      localStorage.removeItem('currentCafeteria');
    }
  }, [currentCafeteria]);

  useEffect(() => {
    if (deliveryType) {
      localStorage.setItem('deliveryType', deliveryType);
    } else {
      localStorage.removeItem('deliveryType');
    }
  }, [deliveryType]);

  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
  const userRole = user?.role || 'guest';

  const getRoleName = (role) => {
    switch (role) {
      case 'student': return 'Estudiante';
      case 'professor': return 'Docente';
      case 'staff': return 'Personal';
      default: return 'Invitado';
    }
  };

  const getDefaultPickupTime = () => {
    const now = new Date();
    const maxPreparationTime = food_list.length > 0
      ? Math.max(
        ...food_list
          .filter((item) => {
            const key = Object.keys(cartItems).find(k => k.startsWith(item._id));
            return cartItems[key]?.quantity > 0;
          })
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

  const handleExtraToggle = (food_id, bastimento, extraName) => {
    const key = bastimento ? `${food_id}_${bastimento}` : food_id;
    const item = cartItems[key];
    if (!item) return;

    const newSelectedExtras = item.selected_extras.includes(extraName)
      ? item.selected_extras.filter((extra) => extra !== extraName)
      : [...item.selected_extras, extraName];

    addToCart(food_id, bastimento, item.additional_price || 0, newSelectedExtras);
  };

  const generateNotes = () => {
    const notes = Object.entries(cartItems)
      .filter(([_, entry]) => entry.quantity > 0)
      .map(([key, entry], idx) => {
        const product = food_list.find((p) => p._id === entry.food_id);
        if (!product) return '';
        const bastimentoNote = entry.bastimento ? `Bastimento: ${entry.bastimento}` : '';
        const extrasNote = entry.selected_extras?.length > 0
          ? `Extras: ${entry.selected_extras.join(', ')}`
          : '';
        return `Item ${idx + 1}: ${product.name}${bastimentoNote ? `\n${bastimentoNote}` : ''}${extrasNote ? `\n${extrasNote}` : ''}`;
      })
      .filter(note => note);
    return notes.length > 0 ? notes.join('\n\n') : 'Ningún bastimento ni extra seleccionado';
  };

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
          .filter((item) => {
            const key = Object.keys(cartItems).find(k => k.startsWith(item._id));
            return cartItems[key]?.quantity > 0;
          })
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

  const getDiscountedPrice = (item, entry) => {
    let basePrice = item.price + (entry?.additional_price || 0);
    if (
      item.is_discount_available &&
      item.discount_percentage > 0 &&
      item.discount_percentage <= 100 &&
      Array.isArray(item.public_discount_goal) &&
      userRole &&
      item.public_discount_goal.includes(userRole)
    ) {
      basePrice = basePrice * (1 - item.discount_percentage / 100);
    }
    const extraCost = (item.extra_price || 0) * (entry?.selected_extras?.length || 0);
    return basePrice + extraCost;
  };

  const handleProceedToCheckout = () => {
    if (!validatePickupTime(pickupTime)) return;
    const notes = generateNotes();
    const combinedFeedback = notes === 'Ningún bastimento ni extra seleccionado' && feedback === ''
      ? ''
      : notes === 'Ningún bastimento ni extra seleccionado'
        ? feedback
        : feedback
          ? `${notes}\n\n${feedback}`
          : notes;

    localStorage.setItem('orderFeedback', combinedFeedback);
    localStorage.setItem('orderRating', rating.toString());
    localStorage.setItem('pickupTime', pickupTime.toISOString());
    navigate('/order');
  };

  const handleDeliveryTypeSelect = (type) => {
    setDeliveryType(type);
    setShowDeliveryModal(false);
  };

  const displayDeliveryType = () => {
    switch (deliveryType) {
      case 'local': return 'En el local';
      case 'out': return 'Para llevar';
      case 'all': return 'No seleccionado';
      default: return 'No seleccionado';
    }
  };

  const applicableCategories = ['Desayuno', 'Almuerzo', 'Ensalada', 'Combo'];
  const subtotal = Object.entries(cartItems).reduce((sum, [key, entry]) => {
    const product = food_list.find((p) => p._id === entry.food_id);
    if (!product) return sum;
    const finalPrice = getDiscountedPrice(product, entry);
    return sum + finalPrice * entry.quantity;
  }, 0);

  const packingCost = deliveryType === 'out'
    ? Object.entries(cartItems).reduce((sum, [_, entry]) => {
      const product = food_list.find((p) => p._id === entry.food_id);
      if (product && applicableCategories.includes(product.category)) {
        return sum + pricePacking * entry.quantity;
      }
      return sum;
    }, 0)
    : 0;

  const total = subtotal + packingCost;

  return (
    <div className='cart'>
      <div className='cart-container'>
        {showDeliveryModal && cafeteriaDeliveryType === 'all' && (
          <div className='delivery-modal'>
            <div className='delivery-modal-content'>
              <h3>Selecciona el tipo de empaque</h3>
              <p>¿Cómo deseas recibir tu pedido?</p>
              <div className='delivery-options'>
                <button onClick={() => handleDeliveryTypeSelect('local')} className='delivery-option-btn'>
                  En el local
                </button>
                <button onClick={() => handleDeliveryTypeSelect('out')} className='delivery-option-btn'>
                  Para llevar
                </button>
              </div>
            </div>
          </div>
        )}

        <div className='cart-items'>
          <div className="cart-items-title">
            <p>Nombre</p>
            <p>Precio</p>
            <p>Cantidad</p>
            <p>Total</p>
            <p>Remover</p>
          </div>
          <hr />
          <div className="cart-items-list">
            {Object.entries(cartItems).map(([key, entry]) => {
              const product = food_list.find((f) => f._id === entry.food_id);
              if (!product) return null;
              const finalPrice = getDiscountedPrice(product, entry);
              return (
                <div key={key} className='cart-items-item'>
                  <div className='cart-item-name'>
                    <p>{product.name}</p>
                    {entry.bastimento && (
                      <p className='cart-item-bastimento'>
                        Bastimento: {entry.bastimento}
                        {entry.additional_price > 0 && (
                          <span> (+<span className="currency-symbol">&#67;&#36;</span>{entry.additional_price.toFixed(2)})</span>
                        )}
                      </p>
                    )}
                    {entry.selected_extras?.length > 0 && (
                      <p className='cart-item-extras'>
                        Extras: {entry.selected_extras.join(', ')}
                        {product.extra_price > 0 && (
                          <span> (+<span className="currency-symbol">&#67;&#36;</span>{(product.extra_price * entry.selected_extras.length).toFixed(2)})</span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="price-container">
                    <span className="current-price">
                      <span className="currency-symbol">&#67;&#36;</span>{finalPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className='cart-item-quantity'>{entry.quantity}</p>
                  <p className='cart-item-total'>
                    <span className="currency-symbol">&#67;&#36;</span>{(finalPrice * entry.quantity).toFixed(2)}
                  </p>
                  <p onClick={() => removeFromCart(entry.food_id, entry.bastimento)} className='cross'>×</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className='cart-bottom'>
          {Object.entries(cartItems).map(([key, entry]) => {
            const product = food_list.find((f) => f._id === entry.food_id);
            if (!product || !product.extras?.length) return null;
            return (
              <div key={key} className='cart-extras'>
                <h3>Extras para {product.name} {entry.bastimento ? `(${entry.bastimento})` : ''}</h3>
                <div className='extras-list'>
                  {product.extras
                    .filter((extra) => extra.is_available)
                    .map((extra, index) => (
                      <div key={index} className='extra-item'>
                        <label className='extra-checkbox-label'>
                          <input
                            type='checkbox'
                            checked={entry.selected_extras?.includes(extra.name) || false}
                            onChange={() => handleExtraToggle(entry.food_id, entry.bastimento, extra.name)}
                          />
                          <span className='extra-checkbox-text'>{extra.name}</span>
                          {product.extra_price > 0 && (
                            <span className='extra-checkbox-price'>
                              (+<span className="currency-symbol">&#67;&#36;</span>{product.extra_price.toFixed(2)})
                            </span>
                          )}
                        </label>
                      </div>
                    ))}
                </div>
              </div>
            );
          })}

          <div className="delivery-type-section">
            <p>Tipo de empaque: {displayDeliveryType()}</p>
            {cafeteriaDeliveryType === 'all' && (
              <button onClick={() => setShowDeliveryModal(true)} className='change-delivery-btn'>
                Cambiar tipo de empaque
              </button>
            )}
          </div>

          <div className="cart-total">
            <div className="user-role-badge">
              Rol: {getRoleName(userRole)}
            </div>
            <h2>Total del carrito</h2>
            <div className="cart-total-details-container">
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p><span className="currency-symbol">&#67;&#36;</span>{subtotal.toFixed(2)}</p>
              </div>
              {deliveryType === "out" && (
                <div className="cart-total-details">
                  <p>Costo por Empaque</p>
                  <p><span className="currency-symbol">&#67;&#36;</span>{packingCost.toFixed(2)}</p>
                </div>
              )}
              <hr />
              <div className="cart-total-details">
                <b>Total</b>
                <b><span className="currency-symbol">&#67;&#36;</span>{total.toFixed(2)}</b>
              </div>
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
              {validationError && <p className="error-message">{validationError}</p>}
              <p className="time-note">Por favor seleccione un tiempo de al menos 15 minutos desde ahora</p>
            </div>

            <div className="rating-feedback">
              <div className="rating">
                <label>Calificación (opcional):</label>
                <div className="stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={star <= rating ? 'filled' : ''}
                      onClick={() => setRating(star)}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              <div className="feedback">
                <label>Notas del pedido:</label>
                <div className="notes">{generateNotes()}</div>
                <label htmlFor="feedback">Notas Adicionales (opcional):</label>
                <textarea
                  id="feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Escribe tus notas adicionales..."
                  rows="3"
                />
              </div>
            </div>
          </div>

          <button
            onClick={handleProceedToCheckout}
            className='checkout-btn'
            disabled={subtotal === 0 || !!validationError || !deliveryType}
          >
            PROCEDER A CHECKOUT
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;