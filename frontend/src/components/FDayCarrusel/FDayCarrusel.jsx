import React, { useContext } from 'react';
import { StoreContext } from '../../context/StoreContext';
import './FDayCarrusel.css';

const FDayCarrusel = ({ cafeteriaId, isCafeteriaOpen }) => {
  const { food_list, addToCart, removeFromCart, cartItems, userRole } = useContext(StoreContext);

  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const today = days[new Date().getDay()];

  const fdayItems = food_list.filter((item) => {
    const isFDayForCafeteria = item.cafeteria_id === cafeteriaId;
    const isAvailableToday =
      (item.available_days?.length > 0 && item.available_days.includes(today)) ||
      (item.is_menu_of_the_day && (!item.available_days || item.available_days.length === 0));
    return isFDayForCafeteria && isAvailableToday;
  });

  const isCafeteriaClosed = !isCafeteriaOpen;

  return (
    <div className="fday-carousel-container">
      <h3 className="fday-carousel-title">Menú del Día</h3>
      {isCafeteriaClosed && (
        <div className="cafeteria-closed-message">
          <p>El cafetín está cerrado. No se pueden añadir elementos al carrito.</p>
        </div>
      )}
      {fdayItems.length > 0 ? (
        <div className="fday-carousel-items">
          {fdayItems.map((item) => {
            const price =
              item.is_discount_available &&
              typeof item.discount_percentage === 'number' &&
              item.discount_percentage > 0 &&
              item.discount_percentage <= 100 &&
              Array.isArray(item.public_discount_goal) &&
              userRole &&
              item.public_discount_goal.includes(userRole)
                ? item.price * (1 - item.discount_percentage / 100)
                : item.price;

            // Deshabilitar si cafetín cerrado o item no disponible
            const isDisabled = isCafeteriaClosed || !item.is_available;

            return (
              <div
                key={item._id}
                className={`fday-carousel-item ${isDisabled ? 'disabled-item' : ''}`}
              >
                <div className="fday-image-container">
                  <img
                    src={item.image || '/path/to/default-image.png'}
                    alt={item.name}
                    className="fday-image"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/path/to/default-image.png';
                    }}
                  />
                  {item.is_discount_available && item.discount_percentage > 0 && (
                    <span className="fday-discount-tag" translate="no">
                      {item.discount_percentage}%
                    </span>
                  )}
                  {cartItems[item._id] > 0 && (
                    <span className="fday-quantity-counter">{cartItems[item._id]}</span>
                  )}
                  {isCafeteriaClosed && (
                    <span className="closed-badge">Cafetín Cerrado</span>
                  )}
                </div>
                <div className="fday-info">
                  <p className="fday-name">{item.name}</p>
                  <p className="fday-description">{item.description}</p>
                  <div className="fday-price-container" translate="no">
                    {item.is_discount_available && item.discount_percentage > 0 && (
                      <span className="fday-original-price">
                        <span className="currency-symbol">&#67;&#36;</span>
                        {item.price.toFixed(2)}
                      </span>
                    )}
                    <span className="fday-current-price">
                      <span className="currency-symbol">&#67;&#36;</span>
                      {price.toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="fday-cart-controls">
                  <button
                    className="fday-cart-button fday-add-button"
                    onClick={() => addToCart(item._id, item.cafeteria_id)}
                    disabled={isDisabled}
                    title={
                      isCafeteriaClosed
                        ? "Este cafetín está cerrado actualmente."
                        : !item.is_available
                        ? "Este producto no está disponible."
                        : "Agregar al carrito"
                    }
                    style={{
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      opacity: isDisabled ? 0.5 : 1
                    }}
                  >
                    +
                  </button>
                  {cartItems[item._id] > 0 && (
                    <button
                      className="fday-cart-button fday-remove-button"
                      onClick={() => removeFromCart(item._id)}
                    >
                      -
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="fday-empty-state">
          <p>No hay elementos destacados disponibles para hoy</p>
        </div>
      )}
    </div>
  );
};

export default FDayCarrusel;