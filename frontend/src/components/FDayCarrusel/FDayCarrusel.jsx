import React, { useContext } from 'react';
import { StoreContext } from '../../context/StoreContext';
import './FDayCarrusel.css';

const FDayCarrusel = ({ cafeteriaId }) => {
  const { food_list, addToCart, removeFromCart, cartItems, userRole } = useContext(StoreContext);

  // Filter featured day items for the specific cafeteria
  const fdayItems = food_list.filter(
    (item) => item.category === 'FDay' && item.cafeteria_id === cafeteriaId
  );

  return (
    <div className="fday-carousel-container">
      <h3 className="fday-carousel-title">Featured Day Items</h3>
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

            return (
              <div key={item._id} className="fday-carousel-item">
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
                    <span className="fday-discount-tag">{item.discount_percentage}%</span>
                  )}
                  {cartItems[item._id] > 0 && (
                    <span className="fday-quantity-counter">{cartItems[item._id]}</span>
                  )}
                </div>
                <div className="fday-info">
                  <p className="fday-name">{item.name}</p>
                  <p className="fday-description">{item.description}</p>
                  <div className="fday-price-container">
                    {item.is_discount_available && item.discount_percentage > 0 && (
                      <span className="fday-original-price">${item.price.toFixed(2)}</span>
                    )}
                    <span className="fday-current-price">${price.toFixed(2)}</span>
                  </div>
                </div>
                <div className="fday-cart-controls">
                  <button
                    className="fday-cart-button fday-add-button"
                    onClick={() => addToCart(item._id, item.cafeteria_id)}
                    disabled={!item.is_available}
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
          <p>No hay elementos destacados disponibles para tu perfil</p>
        </div>
      )}
    </div>
  );
};

export default FDayCarrusel;