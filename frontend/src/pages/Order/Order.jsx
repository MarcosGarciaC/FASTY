import React, { useContext, useEffect, useState } from 'react';
import './Order.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faInfoCircle, faUserTag } from '@fortawesome/free-solid-svg-icons';

const Order = () => {
  const { url } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCancelled, setShowCancelled] = useState(false);

  const user_id = localStorage.getItem('user_id');

  const fetchUserOrders = async () => {
    try {
      const response = await axios.post(`${url}/api/order/user`, { user_id });
      if (response.data.success) {
        setOrders(response.data.data);
      } else {
        setError('No se pudieron obtener las órdenes');
      }
    } catch (err) {
      setError('Error al conectar con el servidor');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user_id) {
      fetchUserOrders();
    }
  }, [user_id]);

  const getStatusText = (status) => {
    const statusMap = {
      'pending': 'Pendiente',
      'confirmed': 'Confirmada',
      'preparing': 'En preparación',
      'ready': 'Lista para recoger',
      'completed': 'Completada',
      'cancelled': 'Cancelada'
    };
    return statusMap[status] || status;
  };

  const getRoleName = (role) => {
    switch(role) {
      case 'student': return 'Estudiante';
      case 'professor': return 'Docente';
      case 'staff': return 'Personal';
      default: return 'Cliente';
    }
  };

  const renderOrderCard = (order) => (
    <div key={order._id} className={`order-card ${order.status}`}>
      <div className="order-card-header">
        <div>
          <h3>Orden #{order.confirmation_code}</h3>
          <p className="order-date">
            {new Date(order.createdAt).toLocaleDateString()} - {new Date(order.pickup_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <span className="order-status">
          {getStatusText(order.status)}
        </span>
      </div>
      
      <div className="order-card-body">
        <div className="order-info-row">
          <p><strong>Cafetería:</strong> {order.cafeteria_id?.name || 'Desconocida'}</p>
          <p><strong>Rol:</strong> <span className={`user-role ${order.user_id?.role || 'unknown'}`}>
            <FontAwesomeIcon icon={faUserTag} /> {getRoleName(order.user_id?.role)}
          </span></p>
        </div>

        <div className="order-items">
          <h4>Items:</h4>
          <ul>
            {order.items.map((item, index) => (
              <li key={index}>
                <span>{item.food_id?.name || 'Item desconocido'} (x{item.quantity})</span>
                <span>C${(item.food_id?.price * item.quantity).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>

        {order.feedback && (
          <p className="order-feedback">
            <strong>Notas:</strong> {order.feedback}
          </p>
        )}

        {order.status === 'cancelled' && (
          <div className="order-cancel-reason">
            <FontAwesomeIcon icon={faInfoCircle} className="cancel-icon" />
            <div>
              <strong>Motivo de cancelación:</strong>
              <p>{order.cancel_reason || 'No especificado por el vendedor'}</p>
            </div>
          </div>
        )}

        <div className="order-total">
          <strong>Total:</strong> C${order.total_amount.toFixed(2)}
        </div>
      </div>
    </div>
  );

  if (!user_id) {
    return (
      <div className="order-container">
        <p>Por favor, inicia sesión para ver tus órdenes.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="order-container">
        <p>Cargando órdenes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-container">
        <p>{error}</p>
      </div>
    );
  }

  const pendingOrders = orders.filter(order => 
    ['pending', 'confirmed', 'preparing', 'ready'].includes(order.status)
  );
  const completedOrders = orders.filter(order => order.status === 'completed');
  const cancelledOrders = orders.filter(order => order.status === 'cancelled');

  return (
    <div className="order-container">
      <h2>Tus Órdenes</h2>
      
      <div className="order-section">
        <h3 className="order-section-title">Órdenes Pendientes</h3>
        {pendingOrders.length === 0 ? (
          <p className="order-empty">No tienes órdenes pendientes.</p>
        ) : (
          <div className="order-list">
            {pendingOrders.map(renderOrderCard)}
          </div>
        )}
      </div>

      <div className="order-section">
        <h3 className="order-section-title">Órdenes Completadas</h3>
        {completedOrders.length === 0 ? (
          <p className="order-empty">No tienes órdenes completadas.</p>
        ) : (
          <div className="order-list">
            {completedOrders.map(renderOrderCard)}
          </div>
        )} 
      </div>

      <button 
        className="toggle-cancelled-btn" 
        onClick={() => setShowCancelled(!showCancelled)}
      >
        <FontAwesomeIcon icon={faTrash} className="toggle-icon" />
        {showCancelled ? 'Ocultar Canceladas' : 'Mostrar Canceladas'} ({cancelledOrders.length})
      </button>

      {showCancelled && (
        <div className="order-section">
          <h3 className="order-section-title">Órdenes Canceladas</h3>
          {cancelledOrders.length === 0 ? (
            <p className="order-empty">No tienes órdenes canceladas.</p>
          ) : (
            <div className="order-list">
              {cancelledOrders.map(renderOrderCard)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Order;