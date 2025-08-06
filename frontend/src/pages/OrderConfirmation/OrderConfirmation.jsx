import React, { useEffect, useState } from 'react';
import './OrderConfirmation.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCheck } from '@fortawesome/free-solid-svg-icons';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const order = state?.order;

  const [timeLeft, setTimeLeft] = useState('');
  const [isCancelDisabled, setIsCancelDisabled] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [orderToCancel, setOrderToCancel] = useState(null);

  useEffect(() => {
    console.log('Order:', order); // Depurar el objeto order
    if (!order?._id) {
      console.error('Order ID is missing or invalid:', order?._id);
    }
    if (!order?.pickup_time) return;

    const interval = setInterval(() => {
      const now = new Date();
      const pickup = new Date(order.pickup_time);
      const diff = pickup - now;

      // Check if more than 5 minutes (300,000 ms) have passed since pickup time
      const fiveMinutes = 5 * 60 * 1000;
      if (now > pickup + fiveMinutes) {
        setIsCancelDisabled(true);
      }

      if (diff <= 0) {
        setTimeLeft('¡Es hora de recoger tu orden!');
        clearInterval(interval);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [order]);

  const handleCancelOrder = async (orderId) => {
    if (!orderId || typeof orderId !== 'string' || orderId === '[object Object]') {
      alert('Error: No se pudo obtener el ID de la orden. Por favor, verifica que la orden se haya cargado correctamente.');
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
      console.log('Cancelando orden con ID:', orderToCancel);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderToCancel}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          // Descomenta si usas autenticación:
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`,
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
        navigate('/orders');
      } else {
        alert(`Error al cancelar la orden: ${result.message}`);
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert(`Error al cancelar la orden: ${error.message || 'No se pudo conectar con el servidor. Verifica que el servidor esté corriendo.'}`);
    }
  };

  if (!order || !order._id) {
    return (
      <div className="order-confirmation-container">
        <p>No se encontraron detalles de la orden o el ID es inválido. Por favor, intenta de nuevo.</p>
        <button className="confirmation-button" onClick={() => navigate('/')}>
          Volver al Inicio
        </button>
      </div>
    );
  }

  return (
    <div className="order-confirmation-container">
      <h2>¡Orden Confirmada!</h2>
      <div className="confirmation-code">
        <h3>Código de Confirmación: <span>{order.confirmation_code}</span></h3>
      </div>
      <div className="order-details">
        <p><strong>Cafetería:</strong> {order.cafeteria_id?.name || 'Desconocida'}</p>
        <p><strong>Estado:</strong> <span className={`order-status ${order.status}`}>{order.status}</span></p>
        <p><strong>Total:</strong> <span className="currency-symbol">C$</span>{order.total_amount.toFixed(2)}</p>
        <p><strong>Hora de Recogida:</strong> {new Date(order.pickup_time).toLocaleString()}</p>
        <p><strong>Tiempo restante:</strong> {timeLeft}</p>
        <p><strong>Método de Pago:</strong> {order.payment_method}</p>
        {order.feedback && <p><strong>Descripción:</strong> {order.feedback}</p>}
        {order.rating > 0 && <p><strong>Calificación:</strong> {order.rating} / 5</p>}
      </div>
      <div className="confirmation-actions">
        <button className="confirmation-button" onClick={() => navigate('/orders')}>
          Ver Mis Órdenes
        </button>
        <button className="confirmation-button secondary" onClick={() => navigate('/')}>
          Volver al Inicio
        </button>
        <button
          className="cancelOrden-button"
          onClick={() => handleCancelOrder(order._id)}
          disabled={isCancelDisabled || order.status !== 'pending' || !order._id}
        >
          Cancelar Orden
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
              placeholder="Ej: Me he equivacado al ordenar..."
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

export default OrderConfirmation;