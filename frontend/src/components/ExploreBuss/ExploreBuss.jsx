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
    if (cafeteriaId === itemId && orderItems.length > 0) {
      // If trying to deselect the current cafeteria and cart is not empty
      const confirmClear = window.confirm(
        "Tienes artículos de esta cafetería en tu carrito. Si los deseleccionas, se vaciarán. ¿Quieres continuar?"
      );
      if (confirmClear) {
        clearCart(); // Clear the cart
        setCafeteriaId("All"); // Deselect the cafeteria
      }
      // If user cancels, do nothing (keep current cafeteriaId)
    } else {
      // Toggle between selecting a new cafeteria or deselecting to "All"
      setCafeteriaId(cafeteriaId === itemId ? "All" : itemId);
    }
  };

  const selectedCafeteria = cafeteriaId !== "All" && filteredCafetinList[0];


  // Function to get status for the current day
  const getDayStatus = (cafeteriaStatus) => {
    return cafeteriaStatus === 'active'
      ? { status: 'Abierto', class: 'open' }
      : { status: 'Cerrado', class: 'closed' };
  };

  return (
    <div className='explore-buss' id='explore-buss'>
      <h1>{cafeteriaId === "All" ? "Explora las distintas cafeterías" : "Cafetería seleccionada"}</h1>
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
              <p>{item.name}</p>
            </div>
          ))}
        </div>
        {selectedCafeteria && (
          <div className="explore-buss__details">
            <h2>{selectedCafeteria.name}</h2>
            <p className="explore-buss__location">
              <i className="fa-solid fa-map-marker-alt"></i> {selectedCafeteria.location || "No hay ubicación disponible."}
            </p>
            <p className="explore-buss__location">
              <i className="fa-solid fa-phone"></i> {selectedCafeteria.contact_phone || "No hay número de contacto disponible."}
            </p>
            <div className="explore-buss__hours">
              <div className="hours-list">
                <div className={`hours-item ${getDayStatus(selectedCafeteria.status).class}`}>
                  <span className="hours-day"></span>
                  <span className="hours-status">
                    <span className={`status-dot ${getDayStatus(selectedCafeteria.status).class}`}></span>
                    {getDayStatus(selectedCafeteria.status).status}
                  </span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default ExploreBuss;