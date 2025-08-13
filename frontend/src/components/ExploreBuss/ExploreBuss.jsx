import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './ExploreBuss.css';
import { StoreContext } from '../../context/StoreContext';

const ExploreBuss = ({ cafeteriaId, setCafeteriaId }) => {
  const { cafetinList, orderItems, clearCart } = useContext(StoreContext);
  const navigate = useNavigate();

  let filteredCafetinList = cafeteriaId === "All"
    ? [...cafetinList].filter(item => item.status === 'active')
    : cafetinList.filter(item => item._id === cafeteriaId && item.status === 'active');

  // Reordenar para destacar "El Chele"
  const cheleIndex = filteredCafetinList.findIndex(item => item.name.toLowerCase() === "el chele");
  if (cheleIndex !== -1 && filteredCafetinList.length > 1) {
    const chele = filteredCafetinList.splice(cheleIndex, 1)[0];
    filteredCafetinList.splice(1, 0, chele);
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
      <h1>Cafetines Afiliados</h1>
      <div className="explore-buss__container">
        <div className="explore-buss__list">
          {filteredCafetinList.map((item) => (
            <div
              onClick={() => handleCafeteriaClick(item._id)}
              key={item._id}
              className={`explore-buss-list__items ${
                cafeteriaId === item._id ? 'active-item' : ''
              }`}
            >
              <img
                src={item.logo}
                alt={item.name}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/default-cafeteria.png'; // Imagen de respaldo
                }}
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