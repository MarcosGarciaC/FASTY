import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './ExploreBuss.css';
import { StoreContext } from '../../context/StoreContext';

const ExploreBuss = ({ cafeteriaId, setCafeteriaId }) => {
  const { cafetinList, orderItems, clearCart } = useContext(StoreContext);
  const navigate = useNavigate();

  const filteredCafetinList = cafeteriaId === "All"
    ? cafetinList
    : cafetinList.filter(item => item._id === cafeteriaId);

  const handleCafeteriaClick = (itemId) => {
    // Solo limpiar el carrito si hay items de otra cafetería
    if (orderItems.length > 0 && orderItems[0].cafeteria_id !== itemId) {
      clearCart();
    }
    
    navigate(`/cafeteria/${itemId}`);
    setCafeteriaId(itemId);
  };

  return (
    <div className='explore-buss' id='explore-buss'>
      <div className="explore-buss__container">
        <div className="explore-buss__list">
          {filteredCafetinList.map((item, index) => (
            <div
              onClick={() => handleCafeteriaClick(item._id)}
              key={index}
              className='explore-buss-list__items'
            >
              <img
                className={cafeteriaId === item._id ? "active" : ""}
                src={item.logo}
                alt={item.name}
              />
              <p>{item.name}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ExploreBuss;