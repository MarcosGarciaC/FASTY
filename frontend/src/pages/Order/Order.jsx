import React, { useContext, useEffect, useState } from 'react';
import './Order.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faInfoCircle, faUserTag, faTimes, faCheck, faCheckCircle } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';

const Notification = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`notification ${type}`} translate="no">
      <span>{message}</span>
      <button className="notification-close" onClick={onClose} aria-label="Cerrar notificación">
        <FontAwesomeIcon icon={faTimes} />
      </button>
    </div>
  );
};

const Order = () => {
  const { url } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const [isCancelDisabled, setIsCancelDisabled] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [notification, setNotification] = useState(null);
  const [expandedOrders, setExpandedOrders] = useState({});

  const user_id = localStorage.getItem('user_id');
  const navigate = useNavigate();

  useEffect(() => {
    orders.forEach(order => {
      if (order.pickup_time) {
        const now = new Date();
        const pickup = new Date(order.pickup_time);
        const fiveMinutes = 5 * 60 * 1000;
        if (now > pickup + fiveMinutes) {
          setIsCancelDisabled(true);
        }
      }
    });
  }, [orders]);

  const fetchUserOrders = async () => {
    try {
      const response = await axios.post(`${url}/api/order/user`, { user_id });

      if (response.data.success) {
        const sortedOrders = response.data.data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setOrders(sortedOrders);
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
      const intervalId = setInterval(fetchUserOrders, 5000);
      return () => clearInterval(intervalId);
    }
  }, [user_id]);

  const getStatusText = (status) => {
    const statusMap = {
      'pending': 'Pendiente',
      'confirmed': 'Confirmada',
      'preparing': 'En preparación',
      'ready': 'Lista para recoger',
      'delivered': 'Entregada',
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

  const handleMarkAsDelivered = async (orderId) => {
    if (!orderId || typeof orderId !== 'string' || orderId === '[object Object]') {
      setNotification({ message: 'Error: ID de orden inválido.', type: 'error' });
      console.error('Invalid orderId:', orderId);
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'delivered' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Error ${response.status}: ${errorData.message || 'No se pudo conectar con el servidor'}`);
      }

      const result = await response.json();
      if (result.success) {
        setNotification({ message: 'Orden marcada como entregada exitosamente.', type: 'success' });
        fetchUserOrders();
      } else {
        setNotification({ message: `Error al marcar la orden como entregada: ${result.message}`, type: 'error' });
      }
    } catch (error) {
      console.error('Error marking order as delivered:', error);
      setNotification({ message: `Error al marcar la orden como entregada: ${error.message}`, type: 'error' });
    }
  };

  const renderOrderCard = (order) => {
    const createdAtRaw = order.created_at || '';
    const pickupTimeRaw = order.pickup_time || '';
    const createdAt = createdAtRaw ? new Date(createdAtRaw) : null;
    const pickupTime = pickupTimeRaw ? new Date(pickupTimeRaw) : null;

    if (!createdAtRaw || !pickupTimeRaw) {
      console.error('Warning: created_at or pickup_time are missing or empty:', order);
    } else if (!createdAt || !pickupTime || isNaN(createdAt) || isNaN(pickupTime)) {
      console.error('Error parsing dates:', { createdAt, pickupTime });
    }

    const createdAtStr = createdAt && !isNaN(createdAt) 
      ? createdAt.toLocaleString('es-NI', { 
          timeZone: 'America/Managua', 
          day: '2-digit', 
          month: '2-digit', 
          year: 'numeric', 
          hour: '2-digit', 
          minute: '2-digit', 
          hour12: true 
        })
      : 'Fecha no disponible';
    const pickupTimeStr = pickupTime && !isNaN(pickupTime) 
      ? pickupTime.toLocaleString('es-NI', { 
          timeZone: 'America/Managua', 
          hour: '2-digit', 
          minute: '2-digit', 
          hour12: true 
        })
      : 'Hora no disponible';

    const isDeliveredDisabled = ['cancelled', 'delivered'].includes(order.status) || !order._id;

    const isExpanded = expandedOrders[order._id] || false;
    const toggleExpand = () => {
      setExpandedOrders(prev => ({
        ...prev,
        [order._id]: !prev[order._id]
      }));
    };

    return (
      <div key={order._id} className={`order-card ${order.status}`} translate="no">
        <div 
          className="order-card-header" 
          onClick={toggleExpand}
          style={{ cursor: 'pointer' }}
        >
          <div>
            <h3>Orden #{order.confirmation_code}</h3>
            <p className="order-date">
              {createdAtStr} - {pickupTimeStr}
            </p>
          </div>
          <span 
            className="order-status"
            data-arrow={isExpanded ? '▲' : '▼'}
          >
            {getStatusText(order.status)}
          </span>
        </div>
        
        {isExpanded && (
          <div className={`order-card-body ${isExpanded ? 'active' : ''}`}>
            <div className="order-info-row">
              <p><strong>Cafetería:</strong> {order.cafeteria_id?.name || 'Desconocida'}</p>
              <p><strong>Rol:</strong> <span className={`user-role ${order.user_id?.role || 'unknown'}`}>
                <FontAwesomeIcon icon={faUserTag} /> {getRoleName(order.user_id?.role)}
              </span></p>
            </div>

            <div className="order-items">
              <h4>Items:</h4>
              <ul>
                {order.items.map((item, index) => {
                  const food = item.food_id || {};
                  const isDiscountApplicable = food.is_discount_available && 
                    food.public_discount_goal?.includes(order.user_id?.role);
                  const basePrice = food.price || 0;
                  const itemPrice = isDiscountApplicable
                    ? basePrice * (1 - (food.discount_percentage || 0) / 100)
                    : basePrice;
                  const extraCost = (food.extra_price || 0) * (item.selected_extras?.length || 0);
                  const bastimentoCost = item.additional_price || 0;
                  const totalItemPrice = (item.quantity * (itemPrice + extraCost + bastimentoCost)).toFixed(2);

                  return (
                    <li key={index} translate="no">
                      <div className="item-details">
                        <span>{food.name || 'Item desconocido'} (x{item.quantity})</span>
                        {item.selected_extras?.length > 0 && (
                          <span className="item-extra">Extras: {item.selected_extras.join(', ')} (+C${((food.extra_price || 0) * item.selected_extras.length).toFixed(2)})</span>
                        )}
                        {item.bastimento && (
                          <span className="item-bastimento">Bastimento: {item.bastimento} (+C${(item.additional_price || 0).toFixed(2)})</span>
                        )}
                        {item.special_instructions && (
                          <span className="item-instructions">Instrucciones: {item.special_instructions}</span>
                        )}
                      </div>
                      <span><span className="currency-symbol" translate="no">&#67;&#36;</span>{totalItemPrice}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {order.feedback && (
              <p className="order-feedback">
                <strong>Notas:</strong> {order.feedback}
              </p>
            )}

            {order.status === 'cancelled' && (
              <div className="order-cancel-reason" translate="no">
                <FontAwesomeIcon icon={faInfoCircle} className="cancel-icon" />
                <div>
                  <strong>Motivo de cancelación:</strong>
                  <p>{order.cancel_reason || 'No especificado por el vendedor'}</p>
                </div>
              </div>
            )}

            <div className="order-total" translate="no">
              <button
                className="cancel-order-button"
                onClick={() => handleCancelOrder(order._id)}
                disabled={isCancelDisabled || order.status !== 'pending' || !order._id}
              >
                Cancelar Orden
              </button>
              {order.status === 'delivered' ? (
                <span className="delivered-indicator">
                  <FontAwesomeIcon icon={faCheckCircle} /> Recibido
                </span>
              ) : (
                <button
                  className="delivered-order-button"
                  onClick={() => handleMarkAsDelivered(order._id)}
                  disabled={isDeliveredDisabled}
                >
                  <FontAwesomeIcon icon={faCheckCircle} /> Marcar como Entregada
                </button>
              )}
              <strong>Total:</strong> <span className="currency-symbol" translate="no">&#67;&#36;</span>{order.total_amount.toFixed(2)}
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleCancelOrder = async (orderId) => {
    if (!orderId || typeof orderId !== 'string' || orderId === '[object Object]') {
      setNotification({ message: 'Error: ID de orden inválido.', type: 'error' });
      console.error('Invalid orderId:', orderId);
      return;
    }

    setOrderToCancel(orderId);
    setShowCancelModal(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancelReason?.trim()) {
      setNotification({ message: 'Debe proporcionar un motivo para cancelar la orden.', type: 'error' });
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderToCancel}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cancel_reason: cancelReason }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Error ${response.status}: ${errorData.message || 'No se pudo conectar con el servidor'}`);
      }

      const result = await response.json();
      if (result.success) {
        setNotification({ message: 'Orden cancelada exitosamente.', type: 'success' });
        setShowCancelModal(false);
        setCancelReason('');
        setOrderToCancel(null);
        fetchUserOrders();
      } else {
        setNotification({ message: `Error al cancelar la orden: ${result.message}`, type: 'error' });
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      setNotification({ message: `Error al cancelar la orden: ${error.message}`, type: 'error' });
    }
  };

  const groupOrdersByDate = (orders) => {
    const grouped = {};
    orders.forEach(order => {
      const createdAt = order.created_at ? new Date(order.created_at) : null;
      if (createdAt && !isNaN(createdAt)) {
        const dateStr = createdAt.toLocaleDateString('es-NI', { timeZone: 'America/Managua' });
        if (!grouped[dateStr]) {
          grouped[dateStr] = [];
        }
        grouped[dateStr].push(order);
      }
    });

    Object.keys(grouped).forEach(date => {
      grouped[date].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    });

    return grouped;
  };

  const today = new Date().toLocaleDateString('es-NI', { timeZone: 'America/Managua' });

  const handleDateFilterToggle = () => {
    if (selectedDate === today || selectedDate === null) {
      setSelectedDate(null);
    } else {
      setSelectedDate(today);
    }
  };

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

  const groupedOrders = groupOrdersByDate(orders.filter(order => order.status !== 'cancelled'));
  const cancelledOrders = orders.filter(order => order.status === 'cancelled');

  const filteredOrders = selectedDate
    ? groupedOrders[selectedDate] || []
    : groupedOrders[today] || [];

  return (
    <div className="order-container">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
      <h2>Tus Órdenes</h2>

      <div className="order-section">
        <h3 className="order-section-title">Órdenes de Hoy ({today})</h3>
        {groupedOrders[today]?.length === 0 ? (
          <p className="order-empty">No tienes órdenes para hoy.</p>
        ) : (
          <div className="order-list">
            {groupedOrders[today]?.map(renderOrderCard)}
          </div>
        )}
      </div>

      {Object.keys(groupedOrders).filter(date => date !== today).length > 0 && (
        <div className="order-section">
          <h3 className="order-section-title">Órdenes de Otros Días</h3>
          {selectedDate && selectedDate !== today ? (
            filteredOrders.length === 0 ? (
              <p className="order-empty">No tienes órdenes para la fecha seleccionada.</p>
            ) : (
              <div className="order-list">
                {filteredOrders.map(renderOrderCard)}
              </div>
            )
          ) : (
            Object.keys(groupedOrders)
              .filter(date => date !== today)
              .sort((a, b) => new Date(b) - new Date(a)) 
              .map(date => (
                <div key={date} className="order-section">
                  <h4>{date}</h4>
                  <div className="order-list">
                    {groupedOrders[date].map(renderOrderCard)}
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      <button 
        className="toggle-cancelled-btn" 
        onClick={() => setShowCancelled(!showCancelled)}
        translate="no"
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
              {cancelledOrders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(renderOrderCard)}
            </div>
          )}
        </div>
      )}

      <div className="date-filter" translate="no">
        <label htmlFor="date-picker">Filtrar por fecha:</label>
        <input
          type="date"
          id="date-picker"
          value={selectedDate || ''}
          onChange={(e) => setSelectedDate(e.target.value ? new Date(e.target.value).toLocaleDateString('es-NI', { timeZone: 'America/Managua' }) : null)}
        />
        <button onClick={handleDateFilterToggle}>
          {selectedDate === today || selectedDate === null ? 'Mostrar todas' : 'Mostrar el día de hoy'}
        </button>
      </div>

      {showCancelModal && (
        <div className="cancel-modal-overlay" translate="no">
          <div className="cancel-modal">
            <h3>Cancelar Orden</h3>
            <p>Por favor ingrese la razón de cancelación:</p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ej: Me he equivocado al ordenar..."
              rows={3}
              className="cancel-reason-input"
            />
            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason('');
                  setOrderToCancel(null);
                }}
                className="cancel-btn"
              >
                <FontAwesomeIcon icon={faTimes} /> Cancelar
              </button>
              <button
                onClick={confirmCancelOrder}
                className="confirm-btn"
              >
                <FontAwesomeIcon icon={faCheck} /> Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Order;