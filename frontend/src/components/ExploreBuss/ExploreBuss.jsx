import React, { useContext } from 'react';
import './ExploreBuss.css';
import { StoreContext } from '../../context/StoreContext';

const ExploreBuss = ({ cafeteriaId, setCafeteriaId }) => {
  const { cafetinList, orderItems, clearCart } = useContext(StoreContext);

  // Filtrar la lista de cafeterías según el cafeteriaId
  const filteredCafetinList = cafeteriaId === "All"
    ? cafetinList
    : cafetinList.filter(item => item._id === cafeteriaId);

  const handleCafeteriaClick = (itemId) => {
    // Limpiar el carrito siempre que se seleccione una cafetería (incluso si es la misma)
    if (orderItems.length > 0) {
      clearCart();
    }
    
    // Toggle entre seleccionar una nueva cafetería o deseleccionar a "All"
    setCafeteriaId(cafeteriaId === itemId ? "All" : itemId);
  };

  const handleBackClick = () => {
    setCafeteriaId("All"); // Deselect cafeteria
  };

  const selectedCafeteria = cafeteriaId !== "All" && filteredCafetinList[0];

  return (
    <div className='explore-buss' id='explore-buss'>
      <div className="explore-buss__container">
        <div className={`explore-buss__list ${selectedCafeteria ? 'with-details' : ''}`}>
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
              {!selectedCafeteria && <p>{item.name}</p>}
            </div>
          ))}
        </div>
        {selectedCafeteria && (
          <div className="explore-buss__details">
            <button 
              className="explore-buss__back-button" 
              onClick={handleBackClick}
              title="Volver a la lista de cafeterías"
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>Atrás</span>
            </button>
            <h2>{selectedCafeteria.name}</h2>
            <p className="explore-buss__location">
              <i className="fa-solid fa-map-marker-alt"></i> {selectedCafeteria.location || "No hay ubicación disponible."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExploreBuss;