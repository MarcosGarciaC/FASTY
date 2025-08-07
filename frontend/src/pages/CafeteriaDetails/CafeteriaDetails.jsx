import React, { useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay';
import './CafeteriaDetails.css';

const CafeteriaDetails = () => {
  const { cafetinList, clearCart, orderItems } = useContext(StoreContext);
  const { cafeteriaId } = useParams();
  const navigate = useNavigate();

  const cafeteria = cafetinList.find(item => item._id === cafeteriaId);

  if (!cafeteria) {
    return (
      <div className="cafeteria-details__error">
        <div className="cafeteria-details__error-content">
          <h2>Cafetería no encontrada</h2>
          <button onClick={() => navigate('/')}>Volver al inicio</button>
        </div>
      </div>
    );
  }

  if (orderItems.length > 0 && orderItems[0].cafeteria_id !== cafeteriaId) {
    clearCart();
  }

  // Translate status to Spanish
  const displayStatus = cafeteria.status === 'active' ? 'Abierto' : 'Cerrado';

  return (
    <div className="cafeteria-details">
      {/* Hero Section compacta */}
      <div
        className="cafeteria-details__hero"
        style={{ backgroundImage: `url(${cafeteria.cover_image || cafeteria.logo || 'https://via.placeholder.com/1200x400'})` }}
      >
        <div className="cafeteria-details__hero-overlay">
          <button className="cafeteria-details__back" onClick={() => navigate('/')}>
            <i className="fa-solid fa-arrow-left"></i>
          </button>

          <div className="cafeteria-details__compact-info">
            <div className="cafeteria-details__logo-title">
              <img src={cafeteria.logo} alt={cafeteria.name} className="cafeteria-details__logo" />
              <div>
                <h1>{cafeteria.name}</h1>
                <p className="cafeteria-details__location">
                  <i className="fa-solid fa-map-marker-alt"></i>
                  {cafeteria.location || 'Ubicación no disponible'}
                </p>
              </div>
            </div>

            <div className="cafeteria-details__meta-info">
              {cafeteria.description && (
                <div className="cafeteria-details__meta-item">
                  <i className="fa-solid fa-circle-info"></i>
                  <span>{cafeteria.description.substring(0, 60)}...</span>
                </div>
              )}
              
              {cafeteria.operating_hours && (
                <div className="cafeteria-details__meta-item">
                  <i className="fa-solid fa-clock"></i>
                  <span>{Object.values(cafeteria.operating_hours)[0]}</span>
                </div>
              )}

              <div className="cafeteria-details__meta-item">
                <i className={`fa-solid ${cafeteria.status === 'active' ? 'fa-check-circle' : 'fa-times-circle'}`}></i>
                <span>{displayStatus}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Section */}
      <div className="cafeteria-details__menu">
        <FoodDisplay cafeteriaId={cafeteriaId} />
      </div>
    </div>
  );
};

export default CafeteriaDetails;