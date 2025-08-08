import React, { useContext, useState } from 'react';
import './FoodItem.css';
import "https://kit.fontawesome.com/ce8be9cf0b.js";
import { StoreContext } from '../../context/StoreContext';
import { AuthContext } from '../../context/AuthContext';

const FoodItem = ({
  id,
  name,
  price,
  description,
  image,
  rating,
  cafeteria_id,
  discount,
  preparation_time,
  isCafeteriaOpen // ✅ ahora el nombre coincide con FoodDisplay
}) => {
  const { cartItems, addToCart, removeFromCart, food_list, orderItems } = useContext(StoreContext);
  const { auth } = useContext(AuthContext);
  const [isExpanded, setIsExpanded] = useState(false);

  const currentCafeteriaId = orderItems.length > 0 ? orderItems[0].cafeteria_id : null;
  const isOtherCafeteria = currentCafeteriaId && currentCafeteriaId !== cafeteria_id;

  const foodInfo = food_list.find(item => item._id === id);
  const isAvailable = foodInfo?.is_available;
  const remainingQty = foodInfo?.daily_quantity - (cartItems[id] || 0);

  const hasDiscount = discount && discount.amount && discount.targets;
  const userRole = auth?.user?.role;
  const appliesToUser = auth.isAuthenticated && userRole && discount?.targets?.includes(userRole);
  const showDiscount = hasDiscount && (appliesToUser || !auth.isAuthenticated);

  // 🔹 Deshabilitar si: otro cafetín, no disponible, sin stock o cafetín cerrado
  const isDisabled = isOtherCafeteria || !isAvailable || remainingQty <= 0 || !isCafeteriaOpen;

  return (
    <div className='food-item'>
      <div className='food-item-img-container'>
        {image ? (
          <img className='food-item-image' src={image} alt={name} />
        ) : (
          <p className='no-image'>No image available</p>
        )}
        <div className='add_minus-icons'>
          {!cartItems[id] ? (
            <i
              className={`fa-solid fa-plus ${isDisabled ? 'disabled' : ''}`}
              onClick={() => !isDisabled && addToCart(id, cafeteria_id)}
              title={
                !isCafeteriaOpen
                  ? "Este cafetín está cerrado actualmente."
                  : !isAvailable
                  ? "Este producto no está disponible."
                  : remainingQty <= 0
                  ? "Ya alcanzaste la cantidad máxima disponible para hoy."
                  : isOtherCafeteria
                  ? "Comida no disponible."
                  : "Agregar al carrito"
              }
              style={{
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                opacity: isDisabled ? 0.5 : 1
              }}
            ></i>
          ) : (
            <div className='food-item-counter'>
              <i className="fa-solid fa-minus" onClick={() => removeFromCart(id)}></i>
              <p className='item-count'>{cartItems[id]}</p>
              <i
                className={`fa-solid fa-plus ${isDisabled ? 'disabled' : ''}`}
                onClick={() => !isDisabled && addToCart(id, cafeteria_id)}
                style={{
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  opacity: isDisabled ? 0.5 : 1
                }}
              ></i>
            </div>
          )}
        </div>
        {showDiscount && (
          <div className={`discount-badge ${appliesToUser || !auth.isAuthenticated ? 'highlight' : ''}`}>
            <span>{discount.amount}% OFF</span>
          </div>
        )}
      </div>
      <div className="food-item-info">
        <div className="food-item-name-rating">
          <h3 className="food-item-name">
            {name}
            {preparation_time > 0 && (
              <small className="prep-time"> ({preparation_time} min)</small>
            )}
          </h3>
        </div>
        <p className={`food-item-desc ${!isExpanded ? 'food-item-desc-truncated' : ''}`}>
          {description}
        </p>
        {description.length > 100 && (
          <button
            className="show-more-link"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Mostrar menos' : 'Mostrar más'}
          </button>
        )}
        <p className="food-item-price" translate="no">
          {showDiscount && (appliesToUser || !auth.isAuthenticated) ? (
            <>
              <span className="original-price">
                <span className="currency-symbol" translate="no">&#67;&#36;</span>{price.toFixed(2)}
              </span>{' '}
              <span className="discounted-price">
                <span className="currency-symbol" translate="no">&#67;&#36;</span>{(price * (1 - discount.amount / 100)).toFixed(2)}
              </span>
            </>
          ) : (
            <>
              <span className="currency-symbol" translate="no">&#67;&#36;</span>{price.toFixed(2)}
            </>
          )}
        </p> 
      </div>
    </div>
  );
};

export default FoodItem;
