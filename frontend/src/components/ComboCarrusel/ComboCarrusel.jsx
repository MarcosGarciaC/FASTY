import React, { useContext } from 'react';
import { StoreContext } from '../../context/StoreContext';
import './ComboCarrusel.css';

const ComboCarrusel = ({ cafeteriaId, isCafeteriaOpen }) => {
  const { food_list, addToCart, removeFromCart, cartItems, userRole } = useContext(StoreContext);

  const combos = food_list.filter(
    (item) => item.category === 'Combo' && item.cafeteria_id === cafeteriaId
  );

  const isCafeteriaClosed = !isCafeteriaOpen;

  return (
    <div className="discount-combo-carousel-container">
      <h3 className="carousel-combo-title">COMBOS</h3>
      {isCafeteriaClosed && (
        <div className="cafeteria-closed-message">
          <p>El cafetín está cerrado. No se pueden añadir elementos al carrito.</p>
        </div>
      )}
      {combos.length > 0 ? (
        <div className="carousel-combo-items">
          {combos.map((item) => {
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
                className={`carousel-combo-item ${isDisabled ? 'disabled-item' : ''}`}
              >
                <div className="food-combo-image-container">
                  <img
                    src={item.image || '/path/to/default-image.png'}
                    alt={item.name}
                    className="food-combo-image"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/path/to/default-image.png';
                    }}
                  />
                  {item.is_discount_available && item.discount_percentage > 0 && (
                    <span className="discount-combo-tag" translate="no">
                      {item.discount_percentage}%
                    </span>
                  )}
                  {cartItems[item._id] > 0 && (
                    <span className="quantity-combo-counter">{cartItems[item._id]}</span>
                  )}
                  {isCafeteriaClosed && (
                    <span className="closed-badge">Cafetín Cerrado</span>
                  )}
                </div>
                <div className="food-combo-info">
                  <p className="food-combo-name">{item.name}</p>
                  <p className="food-combo-description">{item.description}</p>
                  <div className="price-combo-container" translate="no">
                    {item.is_discount_available && item.discount_percentage > 0 && (
                      <span className="original-combo-price">
                        <span className="currency-symbol">&#67;&#36;</span>
                        {item.price.toFixed(2)}
                      </span>
                    )}
                    <span className="current-combo-price">
                      <span className="currency-symbol">&#67;&#36;</span>
                      {price.toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="cart-combo-controls">
                  <button
                    className="cart-combo-button add-combo-button"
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
                      className="cart-combo-button remove-combo-button"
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
        <div className="empty-state">
          <p>No hay combos disponibles para tu perfil</p>
        </div>
      )}
    </div>
  );
};

export default ComboCarrusel;