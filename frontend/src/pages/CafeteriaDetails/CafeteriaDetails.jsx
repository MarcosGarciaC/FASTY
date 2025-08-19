import React, { useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext';
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay';
import './CafeteriaDetails.css';

const CafeteriaDetails = () => {
  const { cafetinList, clearCart, orderItems, cartItems } = useContext(StoreContext);
  const { cafeteriaId } = useParams();
  const navigate = useNavigate();

  const cafeteria = cafetinList.find(item => item._id === cafeteriaId);

  // Check if there are any items in the cart
  const hasItemsInCart = Object.keys(cartItems).length > 0;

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

  // Función para obtener estado en base a hora local de Nicaragua
  const getDisplayStatus = () => {
    if (!cafeteria.opening_hours) {
      return 'Cerrado';
    }

    const nicaraguaTime = new Date().toLocaleString('en-US', { timeZone: 'America/Managua' });
    const now = new Date(nicaraguaTime);

    const dayOfWeek = now.toLocaleDateString('en-US', {
      weekday: 'long',
      timeZone: 'America/Managua',
    }).toLowerCase();

    const todaySchedule = cafeteria.opening_hours[dayOfWeek];

    if (!todaySchedule || !todaySchedule.open || !todaySchedule.close) {
      return 'Cerrado';
    }

    const [openHour, openMin] = todaySchedule.open.split(':').map(Number);
    const [closeHour, closeMin] = todaySchedule.close.split(':').map(Number);

    const openTime = new Date(now);
    openTime.setHours(openHour, openMin, 0);

    const closeTime = new Date(now);
    closeTime.setHours(closeHour, closeMin, 0);

    return now >= openTime && now < closeTime ? 'Abierto' : 'Cerrado';
  };

  const displayStatus = getDisplayStatus();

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
                  <span>{cafeteria.description.substring(0, 30)}...</span>
                </div>
              )}

              {cafeteria.operating_hours && (
                <div className="cafeteria-details__meta-item">
                  <i className="fa-solid fa-clock"></i>
                  <span>{Object.values(cafeteria.operating_hours)[0]}</span>
                </div>
              )}

              <div
                className="cafeteria-details__meta-item"
                style={{
                  backgroundColor: displayStatus === 'Abierto' ? '#00cc00' : '#ff0000',
                  color: '#ffffff',
                  padding: '5px 10px',
                }}
              >
                <i
                  className={`fa-solid ${displayStatus === 'Abierto' ? 'fa-check-circle' : 'fa-times-circle'}`}
                  style={{ color: '#ffffff' }}
                ></i>
                <span style={{ color: '#ffffff' }}>{displayStatus}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Section */}
      <div className="cafeteria-details__menu">
        <FoodDisplay cafeteriaId={cafeteriaId} />
      </div>

      {/* Cart Footer */}
      {hasItemsInCart && (
        <div className="cafeteria-details__cart-footer">
          <Link to="/cart" className="cafeteria-details__cart-button">
            Tienes artículos en el carrito
          </Link>
        </div>
      )}
    </div>
  );
};

export default CafeteriaDetails;