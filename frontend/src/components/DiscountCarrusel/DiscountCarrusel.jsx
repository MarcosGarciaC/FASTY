// DiscountCarrusel.jsx
import React from "react";
import "./DiscountCarrusel.css";
import { StoreContext } from "../../context/StoreContext";
import { useContext } from "react";

const DiscountCarrusel = ({ cafeteriaId }) => {
  const { food_list, addToCart, removeFromCart, cartItems, userRole } =
    useContext(StoreContext);

  const discountedFoods = food_list.filter(
    (food) =>
      food.is_discount_available &&
      food.cafeteria_id === cafeteriaId &&
      food.discount_percentage > 0 &&
      Array.isArray(food.public_discount_goal) &&
      (userRole ? food.public_discount_goal.includes(userRole) : false) // Only include if userRole is in public_discount_goal
  );

  return (
    <div className="discount-carousel-container">
      <h3 className="carousel-title">OFERTAS ESPECIALES!!</h3>
      {discountedFoods.length > 0 ? (
        <div className="carousel-items">
          {discountedFoods.map((food) => (
            <div key={food._id} className="carousel-item">
              <div className="food-image-container">
                <img
                  src={food.image}
                  alt={food.name}
                  className="food-image"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/path/to/default-image.png";
                  }}
                />
                <span className="discount-tag" translate="no">
                  {food.discount_percentage}%
                </span>
                {cartItems[food._id] > 0 && (
                  <span className="quantity-counter">{cartItems[food._id]}</span>
                )}
              </div>
              <div className="food-info">
                <p className="food-name">{food.name}</p>
                <div className="price-container" translate="no">
                  <span className="original-price">
                    <span className="currency-symbol" translate="no">&#67;&#36;</span>
                    {food.price.toFixed(2)}
                  </span>
                  <span className="current-price">
                    <span className="currency-symbol" translate="no">&#67;&#36;</span>
                    {(food.price * (1 - food.discount_percentage / 100)).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="cart-controls">
                <button
                  className="cart-button add-button"
                  onClick={() => addToCart(food._id, food.cafeteria_id)}
                >
                  +
                </button>
                {cartItems[food._id] > 0 && (
                  <button
                    className="cart-button remove-button"
                    onClick={() => removeFromCart(food._id)}
                  >
                    -
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No hay ofertas disponibles para tu perfil</p>
        </div>
      )}
    </div>
  );
};

export default DiscountCarrusel;
