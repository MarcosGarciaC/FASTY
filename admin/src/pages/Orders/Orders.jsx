// Orders.jsx
import React, { useState, useEffect } from 'react';
import './Orders.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faSearch } from '@fortawesome/free-solid-svg-icons';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCancelled, setShowCancelled] = useState(false);
  const [searchTerm, setSearchTerm] = useState(""); // ← Añadido: estado para búsqueda
  const cafeteriaId = localStorage.getItem("cafeteria_id");

  const statusOptions = ['pending', 'completed', 'cancelled'];

  useEffect(() => {
    let intervalId;

    const fetchOrders = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/cafeteria/${cafeteriaId}`);
        const data = await res.json();
        if (data.success) {
          const updatedOrders = data.data.map(order => {
            if (order.status !== 'completed' && order.status !== 'cancelled') {
              const pickupTime = new Date(order.pickup_time);
              const now = new Date();
              if (pickupTime < now) {
                return { ...order, status: 'cancelled', updated: true };
              }
            }
            return order;
          });
          setOrders(updatedOrders);
        }
      } catch (error) {
        console.error("Error fetching orders:", error);
      } finally {
        setLoading(false);
      }
    };

    if (cafeteriaId) {
      fetchOrders();
      intervalId = setInterval(fetchOrders, 5000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [cafeteriaId]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });

      const result = await res.json();
      if (result.success) {
        setOrders(prev =>
          prev.map(order =>
            order._id === orderId ? { ...order, status: newStatus, updated: true } : order
          )
        );

        setTimeout(() => {
          setOrders(prev =>
            prev.map(order =>
              order._id === orderId ? { ...order, updated: false } : order
            )
          );
        }, 1500);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const getTimeRemaining = (pickupTime) => {
    const now = new Date();
    const pickup = new Date(pickupTime);
    const diffMs = pickup - now;

    if (diffMs <= 0) return "Tiempo expirado";

    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;

    return `${hours > 0 ? hours + "h " : ""}${remMins}min`;
  };

  if (loading) return <div className="loading">Cargando órdenes...</div>;
  if (!cafeteriaId) return <div className="error">No se encontró el ID de la cafetería</div>;

  // Filtrar por término de búsqueda
  const filteredOrders = orders.filter(order => {
    const search = searchTerm.toLowerCase();
    return (
      order.confirmation_code?.toLowerCase().includes(search) ||
      order.user_id?.full_name?.toLowerCase().includes(search)
    );
  });

  const pendingOrders = filteredOrders.filter(order => order.status !== 'completed' && order.status !== 'cancelled');
  const completedOrders = filteredOrders.filter(order => order.status === 'completed');
  const cancelledOrders = filteredOrders.filter(order => order.status === 'cancelled');

  const renderOrder = (order) => (
    <div key={order._id} className={`order-item ${order.status} ${order.updated ? 'updated' : ''}`}>
      <div className="order-header">
        <div className="order-meta">
          <span className="order-number">#{order.confirmation_code}</span>
          <span className="order-customer">{order.user_id?.full_name || 'Cliente'}</span>
        </div>
        <div className="order-time">
          {new Date(order.pickup_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          <span className="time-remaining">{getTimeRemaining(order.pickup_time)}</span>
        </div>
      </div>

      <div className="order-details">
        <div className="order-items">
          {order.items.map((item, idx) => (
            <div key={idx} className="order-item-row">
              <span>{item.food_id?.name || 'Platillo'} × {item.quantity}</span>
              <span>C${(item.food_id?.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="order-footer">
          <div className="order-total">Total: C${order.total_amount.toFixed(2)}</div>
          <div className="order-status">
            <select 
              value={order.status} 
              onChange={(e) => handleStatusChange(order._id, e.target.value)}
            >
              {statusOptions.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="orders-container">
      <header className="orders-header">
        <h1>Órdenes</h1>
        <div className="header-controls">
          {/* Añadido: barra de búsqueda */}
          <div className="search-bar">
            <FontAwesomeIcon icon={faSearch} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por nombre o código"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <button 
            className="toggle-cancelled-btn" 
            onClick={() => setShowCancelled(!showCancelled)}
          >
            <FontAwesomeIcon icon={faTrash} className="toggle-icon" />
            {showCancelled ? 'Mostrar Activos' : 'Mostrar Cancelados'} ({cancelledOrders.length})
          </button>
          <div className="refresh-info">Actualizando cada 5 segundos</div>
        </div>
      </header>

      {showCancelled ? (
        <section className="orders-section">
          <h2>Cancelados ({cancelledOrders.length})</h2>
          {cancelledOrders.length > 0 ? (
            <div className="orders-list">
              {cancelledOrders.map(renderOrder)}
            </div>
          ) : (
            <div className="empty-state">No hay órdenes canceladas</div>
          )}
        </section>
      ) : (
        <>
          <section className="orders-section">
            <h2>Pendientes ({pendingOrders.length})</h2>
            {pendingOrders.length > 0 ? (
              <div className="orders-list">
                {pendingOrders.map(renderOrder)}
              </div>
            ) : (
              <div className="empty-state">No hay órdenes pendientes</div>
            )}
          </section>

          <section className="orders-section">
            <h2>Completadas ({completedOrders.length})</h2>
            {completedOrders.length > 0 ? (
              <div className="orders-list">
                {completedOrders.map(renderOrder)}
              </div>
            ) : (
              <div className="empty-state">No hay órdenes completadas</div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Orders;
