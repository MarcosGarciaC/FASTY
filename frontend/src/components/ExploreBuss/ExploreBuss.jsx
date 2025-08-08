import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './ExploreBuss.css';
import { StoreContext } from '../../context/StoreContext';

const ExploreBuss = ({ cafeteriaId, setCafeteriaId }) => {
  const { cafetinList, orderItems, clearCart } = useContext(StoreContext);
  const navigate = useNavigate();

  let filteredCafetinList = cafeteriaId === "All"
    ? [...cafetinList].filter(item => item.status === 'active') // Filtra solo los activos
    : cafetinList.filter(item => item._id === cafeteriaId && item.status === 'active');

  // Reordenar la lista para que "El Chele" siempre esté en la segunda posición
  const cheleIndex = filteredCafetinList.findIndex(item => item.name.toLowerCase() === "el chele");

  if (cheleIndex !== -1 && filteredCafetinList.length > 1) {
    const chele = filteredCafetinList.splice(cheleIndex, 1)[0]; // Quitar "El Chele"
    filteredCafetinList.splice(1, 0, chele); // Insertar en la posición 1 (segundo lugar)
  }

  const handleCafeteriaClick = (itemId) => {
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