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

  // Estado para manejar la cafetería actual
  const [currentCafeteria, setCurrentCafeteria] = useState(() => {
    return localStorage.getItem('currentCafeteria') || null;
  });

  // Estado para el tipo de entrega
  const [deliveryType, setDeliveryType] = useState(() => {
    return localStorage.getItem('deliveryType') || null;
  });
  const [cafeteriaDeliveryType, setCafeteriaDeliveryType] = useState(null); // Store cafeteria's delivery_type
  const [showDeliveryModal, setShowDeliveryModal] = useState(false); // Modal state

  // Fetch cafeteria details to get delivery_type
  useEffect(() => {
    const fetchCafeteria = async () => {
      if (currentCafeteria) {
        try {
          const res = await fetch(`${API_URL}/api/cafetin/${currentCafeteria}`);
          if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
          }
          const data = await res.json();
          if (data.success && data.data) {
            const deliveryTypeFromCafeteria = data.data.delivery_type || 'all';
            setCafeteriaDeliveryType(deliveryTypeFromCafeteria);
            if (deliveryTypeFromCafeteria !== 'all') {
              setDeliveryType(deliveryTypeFromCafeteria);
              setShowDeliveryModal(false);
            } else {
              setShowDeliveryModal(true); // Always show modal if cafeteria allows 'all'
            }
          } else {
            console.error('Failed to fetch cafeteria:', data.message);
            setShowDeliveryModal(true); // Fallback to allow user selection
          }
        } catch (err) {
          console.error('Error fetching cafeteria:', err.message);
          setCafeteriaDeliveryType(null);
          setShowDeliveryModal(true); // Fallback to allow user selection
        }
      }
    };
    fetchCafeteria();
  }, [currentCafeteria]);

  // Prevent scrolling when modal is open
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

  // Sincronizar con localStorage
  useEffect(() => {
    if (currentCafeteria) {
      localStorage.setItem('currentCafeteria', currentCafeteria);
    } else {
      localStorage.removeItem('currentCafeteria');
    }
  }, [currentCafeteria]);

  // Sincronizar tipo de entrega con localStorage
  useEffect(() => {
    if (deliveryType) {
      localStorage.setItem('deliveryType', deliveryType);
    } else {
      localStorage.removeItem('deliveryType');
    }
  }, [deliveryType]);

  // Verificar consistencia al cargar/modificar el carrito
  useEffect(() => {
    const itemsInCart = food_list.filter(item => cartItems[item._id]?.quantity > 0);
    
    if (itemsInCart.length === 0) {
      setCurrentCafeteria(null);
      setCafeteriaDeliveryType(null);
      setDeliveryType(null);
      setShowDeliveryModal(false);
      return;
    }

    const firstCafeteriaId = itemsInCart[0].cafeteria_id;
    const allSameCafeteria = itemsInCart.every(item => 
      item.cafeteria_id && item.cafeteria_id === firstCafeteriaId
    );

    if (allSameCafeteria) {
      setCurrentCafeteria(firstCafeteriaId);
    } else {
      setCurrentCafeteria(null);
      setCafeteriaDeliveryType(null);
      setDeliveryType(null);
      setShowDeliveryModal(false);
    }
  }, [cartItems, food_list]);

  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
  const userRole = user?.role || 'guest';

  const getRoleName = (role) => {
    switch(role) {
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
            .filter((item) => cartItems[item._id]?.quantity > 0)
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

  // Generate bastimento notes
  const generateBastimentoNotes = () => {
    const itemsWithBastimento = food_list
      .filter(item => cartItems[item._id]?.quantity > 0 && cartItems[item._id].bastimento)
      .map((item, index) => `item ${index + 1}: Bastimento ${cartItems[item._id].bastimento}`);
    return itemsWithBastimento.length > 0 ? itemsWithBastimento.join('\n') : 'Ningún bastimento seleccionado';
  };

  const getExtraProducts = () => {
    if (!currentCafeteria || !food_list) return [];
    
    return food_list.filter(item => {
      const isSameCafeteria = item.cafeteria_id === currentCafeteria;
      const isAvailable = item.is_available === true;
      const isValidCategory = item.category === "Bebida" || item.category === "Otros";
      return isSameCafeteria && isAvailable && isValidCategory;
    });
  };

  const extraProducts = getExtraProducts();

  if (!currentCafeteria && Object.keys(cartItems).length > 0) {
    return (
      <div className='cart'>
        <div className='cart-container'>
          <div className='cart-error-message'>
            <h3>¡Configuración inválida!</h3>
            <p>Se detectaron productos de múltiples cafeterías o sin cafetería asignada.</p>
            <div className='error-actions'>
              <button onClick={() => navigate('/menu')}>Volver al menú</button>
              <button onClick={() => {
                Object.keys(cartItems).forEach(id => removeFromCart(id));
                setCurrentCafeteria(null);
                setCafeteriaDeliveryType(null);
                setDeliveryType(null);
                setShowDeliveryModal(false);
              }}>
                Vaciar carrito
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            .filter((item) => cartItems[item._id]?.quantity > 0)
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
    let basePrice = item.price;
    // Include bastimento price if it exists
    const bastimentoPrice = cartItems[item._id]?.bastimentoPrice || 0;
    basePrice += bastimentoPrice;

    if (
      item.is_discount_available &&
      typeof item.discount_percentage === 'number' &&
      item.discount_percentage > 0 &&
      item.discount_percentage <= 100 &&
      Array.isArray(item.public_discount_goal) &&
      userRole &&
      item.public_discount_goal.includes(userRole)
    ) {
      return basePrice * (1 - item.discount_percentage / 100);
    }
    return basePrice;
  };

  const handleProceedToCheckout = () => {
    if (!validatePickupTime(pickupTime)) return;
    
    // Concatenate bastimento notes and user feedback
    const bastimentoNotes = generateBastimentoNotes();
    const combinedFeedback = bastimentoNotes === 'Ningún bastimento seleccionado' && feedback === ''
      ? ''
      : bastimentoNotes === 'Ningún bastimento seleccionado'
      ? feedback
      : feedback
      ? `${bastimentoNotes}\n\n${feedback}`
      : bastimentoNotes;
    
    localStorage.setItem('orderFeedback', combinedFeedback);
    localStorage.setItem('orderRating', rating.toString());
    localStorage.setItem('pickupTime', pickupTime.toISOString());
    navigate('/order');
  };

  const handleAddToCart = (productId) => {
    const product = food_list.find(item => item._id === productId);
    if (!product) return;

    if (Object.keys(cartItems).length === 0) {
      setCurrentCafeteria(product.cafeteria_id);
    }

    addToCart(productId);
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
  const packingCost = deliveryType === 'out' ? food_list.reduce((sum, item) => {
    if (cartItems[item._id]?.quantity > 0 && applicableCategories.includes(item.category)) {
      return sum + pricePacking * cartItems[item._id].quantity;
    }
    return sum;
  }, 0) : 0;

  const baseSubtotal = food_list.reduce((sum, item) => {
    if (cartItems[item._id]?.quantity > 0) {
      const finalPrice = getDiscountedPrice(item);
      return sum + finalPrice * cartItems[item._id].quantity;
    }
    return sum;
  }, 0);

  const subtotal = baseSubtotal;
  const deliveryFee = deliveryType === 'out' ? 0 : 0; // Add delivery fee for takeaway
  const preorderFee = 0;
  const total = subtotal + packingCost + deliveryFee + (subtotal > 0 ? preorderFee : 0);

  return (
    <div className='cart'>
      <div className='cart-container'>
        {showDeliveryModal && cafeteriaDeliveryType === 'all' && (
          <div className='delivery-modal'>
            <div className='delivery-modal-content'>
              <h3>Selecciona el tipo de empaque</h3>
              <p>¿Cómo deseas recibir tu pedido?</p>
              <div className='delivery-options'>
                <button 
                  onClick={() => handleDeliveryTypeSelect('local')}
                  className='delivery-option-btn'
                >
                  En el local
                </button>
                <button 
                  onClick={() => handleDeliveryTypeSelect('out')}
                  className='delivery-option-btn'
                >
                  Para llevar
                </button>
              </div>
            </div>
          </div>
        )}

        <div className='cart-items'>
          <div className="cart-items-title" translate="no">
            <p>Nombre</p>
            <p>Precio</p>
            <p>Cantidad</p>
            <p>Total</p>
            <p>Remover</p>
          </div>
          <hr />
          <div className="cart-items-list">
            {food_list.map((item) => {
              if (cartItems[item._id]?.quantity > 0) {
                const finalPrice = getDiscountedPrice(item);
                const bastimentoName = cartItems[item._id].bastimento;
                return (
                  <div key={item._id} className='cart-items-item'>
                    <div className='cart-item-name'>
                      <p>{item.name}</p>
                      {bastimentoName && (
                        <p className='cart-item-bastimento'>
                          Bastimento: {bastimentoName}
                          {cartItems[item._id].bastimentoPrice > 0 && (
                            <span> (+<span className="currency-symbol" translate="no">&#67;&#36;</span>{cartItems[item._id].bastimentoPrice.toFixed(2)})</span>
                          )}
                        </p>
                      )}
                    </div>
                    <div className="price-container" translate="no">
                      <span className="current-price">
                        <span className="currency-symbol" translate="no">&#67;&#36;</span>{finalPrice.toFixed(2)}
                      </span>
                    </div>
                    <p className='cart-item-quantity'>{cartItems[item._id].quantity}</p>
                    <p className='cart-item-total' translate="no">
                      <span className="currency-symbol" translate="no">&#67;&#36;</span>{(finalPrice * cartItems[item._id].quantity).toFixed(2)}
                    </p>
                    <p onClick={() => removeFromCart(item._id)} className='cross'>×</p>
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>

        <div className='cart-bottom'>
          <div className="cart-extras">
            <h3>Productos adicionales de este cafetín</h3>
            {extraProducts.length > 0 ? (
              <div className="extras-list">
                {extraProducts.map((item) => {
                  const finalPrice = getDiscountedPrice(item);
                  return (
                    <div key={item._id} className="extra-item" translate="no">
                      <div className="extra-item-info">
                        <div className="extra-item-details">
                          <p className="extra-item-name">{item.name}</p>
                          <div className="extra-item-price-container" translate="no">
                            <span className="extra-item-price" translate="no">
                              <span className="currency-symbol" translate="no">&#67;&#36;</span>{finalPrice.toFixed(2)}
                            </span>
                            {item.is_discount_available && item.public_discount_goal?.includes(userRole) && (
                              <span className="extra-item-discount" translate="no">
                                {item.discount_percentage}% OFF
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleAddToCart(item._id)}
                        className="add-extra-btn"
                      >
                        + Añadir
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="no-extras-message">
                {Object.keys(cartItems).length > 0 
                  ? "No hay más productos disponibles en este cafetín" 
                  : "Añade productos para ver opciones adicionales"}
              </p>
            )}
          </div>

          <div className="delivery-type-section">
            <p>Tipo de empaque: {displayDeliveryType()}</p>
            {cafeteriaDeliveryType === 'all' && (
              <button 
                onClick={() => setShowDeliveryModal(true)}
                className='change-delivery-btn'
              >
                Cambiar tipo de empaque
              </button>
            )}
          </div>

          <div className="cart-total" translate="no">
            <div className="user-role-badge">
              Rol: {getRoleName(userRole)}
            </div>
            <h2>Total del carrito</h2>
            <div className="cart-total-details-container" translate="no">
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p><span className="currency-symbol" translate="no">&#67;&#36;</span>{subtotal.toFixed(2)}</p>
              </div>
              {deliveryType === "out" && (
                <div className="cart-total-details">
                  <p>Costo por Empaque</p>
                  <p><span className="currency-symbol" translate="no">&#67;&#36;</span>{packingCost.toFixed(2)}</p>
                </div>
              )}
              <hr />
              <div className="cart-total-details" translate="no">
                <b>Total</b>
                <b><span className="currency-symbol" translate="no">&#67;&#36;</span>{total.toFixed(2)}</b>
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
              {validationError && (
                <p className="error-message">{validationError}</p>
              )}
              <p className="time-note">
                Por favor seleccione un tiempo de al menos 15 minutos desde ahora
              </p>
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
                <label>Bastimentos Seleccionados:</label>
                <div className="bastimento-notes">{generateBastimentoNotes()}</div>
                <label htmlFor="feedback">Notas Adicionales (opcional):</label>
                <textarea
                  id="feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Escribe tus notas adicionales para el producto..."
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