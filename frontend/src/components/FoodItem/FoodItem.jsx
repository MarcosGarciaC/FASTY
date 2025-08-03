import React, { useContext, useState } from 'react';
   import './FoodItem.css';
   import "https://kit.fontawesome.com/ce8be9cf0b.js";
   import { StoreContext } from '../../context/StoreContext';
   import { AuthContext } from '../../context/AuthContext';

   const FoodItem = ({ id, name, price, description, image, rating, cafeteria_id, discount }) => {
     const { cartItems, addToCart, removeFromCart, url, orderItems, food_list } = useContext(StoreContext);
     const { auth } = useContext(AuthContext);
     const [isExpanded, setIsExpanded] = useState(false);

     const currentCafeteriaId = orderItems.length > 0 ? orderItems[0].cafeteria_id : null;
     const isOtherCafeteria = currentCafeteriaId && currentCafeteriaId !== cafeteria_id;

     const foodInfo = food_list.find(item => item._id === id);
     const isAvailable = foodInfo?.is_available;
     const remainingQty = foodInfo?.daily_quantity - (cartItems[id] || 0);
     const preparationTime = foodInfo?.preparation_time; // Get from food_list

     const isDisabled = isOtherCafeteria || !isAvailable || remainingQty <= 0;

     const hasDiscount = discount && discount.amount && discount.targets;
     const userRole = auth?.user?.role;
     const appliesToUser = auth.isAuthenticated && userRole && discount?.targets?.includes(userRole);

     const showDiscount = hasDiscount && (appliesToUser || !auth.isAuthenticated);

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
                   !isAvailable
                     ? "Este producto no está disponible."
                     : remainingQty <= 0
                     ? "Ya alcanzaste la cantidad máxima disponible para hoy."
                     : isOtherCafeteria
                     ? "Comida no disponible."
                     : "Agregar al carrito"
                 }
                 style={{ cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.5 : 1 }}
               ></i>
             ) : (
               <div className='food-item-counter'>
                 <i className="fa-solid fa-minus" onClick={() => removeFromCart(id)}></i>
                 <p className='item-count'>{cartItems[id]}</p>
                 <i
                   className={`fa-solid fa-plus ${isDisabled ? 'disabled' : ''}`}
                   onClick={() => !isDisabled && addToCart(id, cafeteria_id)}
                   style={{ cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.5 : 1 }}
                 ></i>
               </div>
             )}
           </div>
           {showDiscount && (
             <div className={`discount-badge ${appliesToUser || !auth.isAuthenticated ? 'highlight' : ''}`}>
               <span>{discount.amount}% OFF</span>
               {/*<small>Para: {appliesToUser ? userRole && [
                 { role: 'student', label: 'Estudiantes' },
                 { role: 'professor', label: 'Profesores' },
                 { role: 'admin_worker', label: 'Personal' }
               ].find(r => r.role === userRole).label : 'Todos'}</small>*/}
             </div>
           )}
         </div>
         <div className="food-item-info">
           <div className="food-item-name-rating">
             <h3 className="food-item-name">
               {name}
               {preparationTime > 0 && (
                 <small className="prep-time"> ({preparationTime} min)</small>
               )}
             </h3>
             {/*<span className="food-item-rating">⭐ {rating}</span>*/}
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
           <p className="food-item-price">
             {showDiscount && (appliesToUser || !auth.isAuthenticated) ? (
               <>
                 <span className="original-price">C${price.toFixed(2)}</span>{' '}
                 <span className="discounted-price">C${(price * (1 - discount.amount / 100)).toFixed(2)}</span>
               </>
             ) : (
               <>C${price.toFixed(2)}</>
             )}
           </p>
         </div>
       </div>
     );
   };

   export default FoodItem;