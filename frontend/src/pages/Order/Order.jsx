import React, { useContext, useEffect, useState } from 'react';
import './Order.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faInfoCircle, faUserTag, faTimes, faCheck } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';

const Order = () => {
  const { url } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const [isCancelDisabled, setIsCancelDisabled] = useState(false); // Estado para deshabilitar el botón
  const [showCancelModal, setShowCancelModal] = useState(false); // Estado para el modal
  const [cancelReason, setCancelReason] = useState(''); // Motivo de cancelación
  const [orderToCancel, setOrderToCancel] = useState(null); // Orden a cancelar

  const user_id = localStorage.getItem('user_id');
  const navigate = useNavigate();

  // Calcular si el botón debe deshabilitarse después de 5 minutos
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
      const userId = user._id;
const userRole = user.role;
      const response = await axios.post(`${url}/api/order/user`, { user_id });
      const res = await axios.get(`${API}/order/user/${userId}?role=${userRole}`);

      if (res.data.success) {
        setOrders(res.data.data);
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

  const renderOrderCard = (order) => {
  const role = order.user_id?.role || "Cliente";

  return (
    <div
      key={order._id}
      className="bg-white shadow-md rounded-lg p-4 mb-4 border border-gray-200"
    >
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-lg font-semibold">Orden #{order.confirmation_code}</h2>
        <span
          className={`px-3 py-1 rounded-full text-white text-sm ${
            order.status === "pending"
              ? "bg-yellow-400"
              : order.status === "completed"
              ? "bg-green-500"
              : "bg-red-500"
          }`}
        >
          {order.status === "pending"
            ? "Pendiente"
            : order.status === "completed"
            ? "Completada"
            : "Cancelada"}
        </span>
      </div>

      <p className="text-sm text-gray-500 mb-1">
        {order.pickup_time
          ? `Hora de entrega: ${new Date(order.pickup_time).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}`
          : "Invalid Date"}
      </p>

      <p className="mb-1">
        <strong>Cafetería:</strong> {order.cafeteria_id?.name || "Desconocida"}
      </p>

      <p className="mb-3 flex items-center gap-2">
        <strong>Rol:</strong>
        <span className="bg-blue-700 text-white rounded-xl px-3 py-1 text-sm flex items-center">
          <i className="fa fa-user mr-1"></i> {role.charAt(0).toUpperCase() + role.slice(1)}
        </span>
      </p>

      <div className="bg-gray-100 p-3 rounded-md mb-4">
        <p className="font-semibold text-red-700 mb-2">Items:</p>
        {order.items.map((item, index) => {
          const food = item.food_id;
          const quantity = item.quantity;

          if (!food) return null;

          const price = food.price ?? 0;
          const discountedPrice = food.discounted_price ?? price;
          const hasDiscount = discountedPrice < price;

          return (
            <div
              key={index}
              className="flex justify-between items-center border-b border-gray-300 py-1"
            >
              <span>
                {food.name} (x{quantity})
              </span>
              <span>
                {hasDiscount ? (
                  <>
                    <span className="line-through text-gray-500 mr-2">
                      C${(price * quantity).toFixed(2)}
                    </span>
                    <span className="text-green-600 font-semibold">
                      C${(discountedPrice * quantity).toFixed(2)}
                    </span>
                  </>
                ) : (
                  <span>C${(price * quantity).toFixed(2)}</span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center mt-2">
        <button className="bg-red-700 text-white px-4 py-2 rounded-md hover:bg-red-800 transition">
          Cancelar Orden
        </button>
        <p className="font-bold text-red-600 text-lg">
          Total: C${order.total_amount?.toFixed(2) || "0.00"}
        </p>
      </div>
    </div>
  );
};


  // Función para manejar la cancelación de la orden
  const handleCancelOrder = async (orderId) => {
    if (!orderId || typeof orderId !== 'string' || orderId === '[object Object]') {
      alert('Error: No se pudo obtener el ID de la orden. Por favor, verifica que la orden se haya cargado correctamente.');
      console.error('Invalid orderId:', orderId);
      return;
    }

    setOrderToCancel(orderId);
    setShowCancelModal(true);
  };

  // Función para confirmar la cancelación
  const confirmCancelOrder = async () => {
    if (!cancelReason?.trim()) {
      alert('Debe proporcionar un motivo para cancelar la orden.');
      return;
    }

    try {
      console.log('Cancelando orden con ID:', orderToCancel);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderToCancel}/cancel`, {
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
        fetchUserOrders(); // Recargar las órdenes después de cancelar
      } else {
        alert(`Error al cancelar la orden: ${result.message}`);
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert(`Error al cancelar la orden: ${error.message || 'No se pudo conectar con el servidor. Verifica que el servidor esté corriendo.'}`);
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