import React, { useContext, useEffect, useState } from 'react';
import './Order.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faInfoCircle, faUserTag, faTimes, faCheck, faTruck } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';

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

  const user_id = localStorage.getItem('user_id');
  const navigate = useNavigate();

  // Calcular si el botón de cancelar debe deshabilitarse después de 5 minutos
  useEffect(() => {
    const checkCancelDisable = () => {
      const now = new Date();
      const fiveMinutes = 5 * 60 * 1000;
      const isDisabled = orders.some(order => {
        if (order.pickup_time) {
          const pickup = new Date(order.pickup_time);
          return now > new Date(pickup.getTime() + fiveMinutes);
        }
        return false;
      });
      setIsCancelDisabled(isDisabled);
    };

    checkCancelDisable();
  }, [orders]);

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
      console.error('Fetch orders error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user_id) {
      fetchUserOrders(); // Carga inicial
      const intervalId = setInterval(fetchUserOrders, 5000); // Actualiza cada 5 segundos

      return () => clearInterval(intervalId); // Limpieza al desmontar
    }
  }, [user_id]);

  const getStatusText = (status) => {
    const statusMap = {
      pending: 'Pendiente',
      confirmed: 'Confirmada',
      preparing: 'En preparación',
      ready: 'Lista para recoger',
      delivered: 'Entregada',
      completed: 'Completada',
      cancelled: 'Cancelada'
    };
    return statusMap[status] || status;
  };

  const getRoleName = (role) => {
    switch (role) {
      case 'student': return 'Estudiante';
      case 'professor': return 'Docente';
      case 'staff': return 'Personal';
      default: return 'Cliente';
    }
  };

  const handleMarkAsDelivered = async (orderId) => {
    if (!orderId || typeof orderId !== 'string') {
      alert('Error: ID de orden inválido.');
      console.error('Invalid orderId:', orderId);
      return;
    }

    try {
      const response = await fetch(`${url}/api/order/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'delivered' }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error ${response.status}: ${errorText || 'No se pudo conectar con el servidor'}`);
      }

      const result = await response.json();
      if (result.success) {
        alert('Orden marcada como entregada.');
        fetchUserOrders();
      } else {
        alert(`Error al marcar la orden como entregada: ${result.message}`);
      }
    } catch (error) {
      console.error('Error marking order as delivered:', error);
      alert(`Error al marcar la orden como entregada: ${error.message || 'No se pudo conectar con el servidor.'}`);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!orderId || typeof orderId !== 'string' || orderId === '[object Object]') {
      alert('Error: No se pudo obtener el ID de la orden.');
      console.error('Invalid orderId:', orderId);
      return;
    }

    setOrderToCancel(orderId);
    setShowCancelModal(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancelReason?.trim()) {
      alert('Debe proporcionar un motivo para cancelar la orden.');
      return;
    }

    try {
      const response = await fetch(`${url}/api/order/${orderToCancel}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cancel_reason: cancelReason }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error ${response.status}: ${errorText || 'No se pudo conectar con el servidor'}`);
      }

      const result = await response.json();
      if (result.success) {
        alert('Orden cancelada exitosamente.');
        setShowCancelModal(false);
        setCancelReason('');
        setOrderToCancel(null);
        fetchUserOrders();
      } else {
        alert(`Error al cancelar la orden: ${result.message}`);
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert(`Error al cancelar la orden: ${error.message || 'No se pudo conectar con el servidor.'}`);
    }
  };

  // Group orders by date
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
      } else {
        console.warn('Invalid created_at date for order:', order);
      }
    });

    // Sort orders within each date by pickup time
    Object.keys(grouped).forEach(date => {
      grouped[date].sort((a, b) => {
        const timeA = a.pickup_time ? new Date(a.pickup_time) : new Date(0);
        const timeB = b.pickup_time ? new Date(b.pickup_time) : new Date(0);
        return timeA - timeB;
      });
    });

    return grouped;
  };

  const today = new Date().toLocaleDateString('es-NI', { timeZone: 'America/Managua' });

  const handleDateFilterToggle = () => {
    if (selectedDate === today || selectedDate === null) {
      setSelectedDate(null); // Show all orders
    } else {
      setSelectedDate(today); // Show only today's orders
    }
  };

  const renderOrderCard = (order) => {
    if (!order._id || !order.created_at || !order.pickup_time) {
      console.warn('Skipping order due to missing required fields:', order);
      return null;
    }

    const createdAt = new Date(order.created_at);
    const pickupTime = new Date(order.pickup_time);

    if (isNaN(createdAt) || isNaN(pickupTime)) {
      console.warn('Skipping order due to invalid dates:', order);
      return null;
    }

    const createdAtStr = createdAt.toLocaleDateString('es-NI', { timeZone: 'America/Managua' });
    const pickupTimeStr = pickupTime.toLocaleTimeString('es-NI', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Managua' });

    return (
      <div key={order._id} className={`order-card ${order.status}`}>
        <div className="order-card-header">
          <div>
            <h3>Orden #{order.confirmation_code}</h3>
            <p className="order-date">
              {createdAtStr} - {pickupTimeStr}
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
              {order.items.map((item, index) => {
                const food = item.food_id || {};
                const isDiscountApplicable = food.is_discount_available &&
                  food.public_discount_goal?.includes(order.user_id?.role);
                const basePrice = food.price || 0;
                const itemPrice = isDiscountApplicable
                  ? basePrice * (1 - (food.discount_percentage || 0) / 100)
                  : basePrice;
                const totalItemPrice = (itemPrice * item.quantity).toFixed(2);

                return (
                  <li key={index}>
                    <span>{food.name || 'Item desconocido'} (x{item.quantity})</span>
                    <span>C${totalItemPrice}</span>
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
            <div className="order-cancel-reason">
              <FontAwesomeIcon icon={faInfoCircle} className="cancel-icon" />
              <div>
                <strong>Motivo de cancelación:</strong>
                <p>{order.cancel_reason || 'No especificado por el vendedor'}</p>
              </div>
            </div>
          )}

          <div className="order-total">
            <div className="order-actions">
              <button
                className="cancel-order-button"
                onClick={() => handleCancelOrder(order._id)}
                disabled={isCancelDisabled || order.status !== 'pending' || order.status === 'delivered'}
              >
                Cancelar Orden
              </button>
              <button
                className="deliver-order-button"
                onClick={() => handleMarkAsDelivered(order._id)}
                disabled={order.status !== 'ready' && order.status !== 'preparing'}
              >
                <FontAwesomeIcon icon={faTruck} /> Marcar como Entregada
              </button>
            </div>
            <strong>Total:</strong> C${order.total_amount.toFixed(2)}
          </div>
        </div>
      </div>
    );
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
      <h2>Tus Órdenes</h2>

      <div className="order-section">
        <h3 className="order-section-title">Órdenes de Hoy ({today})</h3>
        {groupedOrders[today]?.length === 0 ? (
          <p className="order-empty">No tienes órdenes para hoy.</p>
        ) : (
          <div className="order-list">
            {groupedOrders[today]?.map(renderOrderCard).filter(card => card !== null)}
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
                {filteredOrders.map(renderOrderCard).filter(card => card !== null)}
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
                    {groupedOrders[date].map(renderOrderCard).filter(card => card !== null)}
                  </div>
                </div>
              ))
          )}
        </div>
      )}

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
              {cancelledOrders.map(renderOrderCard).filter(card => card !== null)}
            </div>
          )}
        </div>
      )}

      <div className="date-filter">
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
        <div className="cancel-modal-overlay">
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