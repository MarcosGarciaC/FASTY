import React, { useEffect, useState } from 'react';
import './OrderConfirmation.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCheck, faUtensils, faClock, faCheckCircle } from '@fortawesome/free-solid-svg-icons';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const order = state?.order;

  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('El cafetín está valorando la orden');
  const [isCancelDisabled, setIsCancelDisabled] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [orderToCancel, setOrderToCancel] = useState(null);

  useEffect(() => {
    if (!order?._id) return;

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 5;
        if (newProgress >= 20 && newProgress < 100) {
          setStatusMessage('Preparando tu orden');
        } else if (newProgress >= 100) {
          setStatusMessage('Retira tu orden');
          clearInterval(progressInterval);
        }
        return newProgress > 100 ? 100 : newProgress;
      });
    }, 3000);

    return () => clearInterval(progressInterval);
  }, [order]);

  const handleCancelOrder = async (orderId) => {
    if (!orderId) return;
    setOrderToCancel(orderId);
    setShowCancelModal(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancelReason?.trim()) {
      alert('Debe proporcionar un motivo para cancelar la orden.');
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

      if (!response.ok) throw new Error('Error al cancelar la orden');

      const result = await response.json();
      if (result.success) {
        setShowCancelModal(false);
        navigate('/orders');
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      alert('Error al cancelar la orden');
    }
  };

  if (!order || !order._id) {
    return (
      <div className="order-confirmation-container">
        <p>No se encontraron detalles de la orden.</p>
        <button className="primary-button" onClick={() => navigate('/')}>
          Volver al Inicio
        </button>
      </div>
    );
  }

  return (
    <div className="order-confirmation-container">
      <div className="confirmation-header">
        <div className="confirmation-code">
          <span>Código: {order.confirmation_code}</span>
        </div>
      </div>

      <div className="order-status-card">
        <div className="status-timeline">
          <div
            className={`timeline-progress ${progress > 20 ? 'active' : ''}`}
            style={{ width: `${progress}%` }}
          ></div>
          <div className="timeline-steps">
            <div className={`timeline-step ${progress >= 20 ? 'active' : ''}`}>
              <div className="step-icon">
                <FontAwesomeIcon icon={faClock} />
              </div>
              <span>Valorando</span>
            </div>
            <div className={`timeline-step ${progress >= 100 ? 'active' : ''}`}>
              <div className="step-icon">
                {progress >= 100 ? <FontAwesomeIcon icon={faCheckCircle} /> : <FontAwesomeIcon icon={faUtensils} />}
              </div>
              <span>{progress >= 100 ? 'Lista' : 'Preparando'}</span>
            </div>
          </div>
        </div>
        <div className="status-message">
          <p>{statusMessage}</p>
        </div>
      </div>

      <div className="order-details-grid">
        <div className="detail-card">
          <h3>Tiempo de Recogida</h3>
          <div className="detail-item">
            <span>Hora estimada:</span>
            <strong>{new Date(order.pickup_time).toLocaleTimeString()}</strong>
          </div>
          <div className="detail-item">
            <span>Duración estimada:</span>
            <strong>15-20 min</strong>
          </div>
        </div>

        <div className="detail-card">
          <h3>Método de Pago</h3>
          <div className="detail-item">
            <span>Tipo:</span>
            <strong>{order.payment_method}</strong>
          </div>
          {order.payment_method === 'tarjeta' && (
            <div className="detail-item">
              <span>Últimos 4 dígitos:</span>
              <strong>•••• 1234</strong>
            </div>
          )}
          <div className="detail-item">
            <span>Total:</span>
            <strong>C${order.total_amount.toFixed(2)}</strong>
          </div>
        </div>
      </div>

      <div className="confirmation-actions">
        <button
          className="cancel-button"
          onClick={() => handleCancelOrder(order._id)}
          disabled={isCancelDisabled || order.status !== 'pending'}
        >
          Cancelar Orden
        </button>
        <button className="primary-button" onClick={() => navigate('/orders')}>
          Ver Mis Órdenes
        </button>
      </div>

      {showCancelModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirmar Cancelación</h3>
            <p>Por favor, indica el motivo de la cancelación:</p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ej: Cambio de planes..."
              rows={3}
            />
            <div className="modal-buttons">
              <button onClick={() => setShowCancelModal(false)} className="secondary-button">
                <FontAwesomeIcon icon={faTimes} /> Volver
              </button>
              <button onClick={confirmCancelOrder} className="primary-button">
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