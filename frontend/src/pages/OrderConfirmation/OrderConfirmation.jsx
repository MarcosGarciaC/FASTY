import React, { useEffect, useState } from 'react';
import './OrderConfirmation.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCheck, faUtensils, faClock, faCheckCircle, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';

const OrderConfirmation = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null); // Initialize as null to fetch from DB
  const [isLoading, setIsLoading] = useState(true); // Track loading state
  const [error, setError] = useState(null); // Track fetch errors
  const [progress, setProgress] = useState(0);
  const [isCancelDisabled, setIsCancelDisabled] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [firstStepText, setFirstStepText] = useState('Valorando');
  const [firstIcon, setFirstIcon] = useState(faClock);

  // Extract order ID from state (for initial fetch)
  const orderId = state?.order?._id;

  // Calculate estimated duration
  const calculateEstimatedDuration = () => {
    if (!order?.pickup_time) return '15-20 min'; // Fallback if pickup_time is missing

    const currentTime = new Date();
    const pickupTime = new Date(order.pickup_time);
    const timeDiff = (pickupTime - currentTime) / (1000 * 60); // Convert to minutes
    const estimatedMin = Math.max(Math.round(timeDiff), 0); // Ensure no negative values
    const estimatedMax = estimatedMin + 5; // Add 5-minute margin

    return `${estimatedMin}-${estimatedMax} min`;
  };

  // Fetch order details from the database
  const fetchOrderDetails = async () => {
    if (!orderId) {
      setError('No se proporcionó un ID de orden válido.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener los detalles de la orden');
      }

      const result = await response.json();
      if (result.success) {
        setOrder(result.data); // Update order with fetched data
        setError(null);
      } else {
        throw new Error(result.message || 'Error en la respuesta del servidor');
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      setError('No se pudieron cargar los detalles de la orden.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch order details on mount and every 5 seconds
  useEffect(() => {
    if (!orderId) return;

    fetchOrderDetails(); // Initial fetch
    const interval = setInterval(fetchOrderDetails, 5000); // Periodic fetch every 5 seconds

    return () => clearInterval(interval); // Cleanup interval on unmount
  }, [orderId]);

  // Update progress and step texts based on order status
  useEffect(() => {
    let progressInterval = null;

    if (order) {
      if (order.order_confirmation === 'accepted' && order.status === 'preparing') {
        setFirstStepText('Aceptada');
        setFirstIcon(faCheck);

        const updateProgress = () => {
          const startDate = new Date(order.updated_at);
          const endDate = new Date(order.pickup_time);
          const now = new Date();

          let newProgress = 20;

          if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            console.error('Invalid dates');
            return;
          }

          const totalMs = endDate.getTime() - startDate.getTime();
          const elapsedMs = now.getTime() - startDate.getTime();

          if (totalMs > 0 && elapsedMs >= 0) {
            newProgress = 20 + (80 * (elapsedMs / totalMs));
            newProgress = Math.min(100, newProgress);
          }

          setProgress(newProgress);
        };

        updateProgress(); // Initial update
        progressInterval = setInterval(updateProgress, 1000);
      } else if (order.status === 'completed' || order.status === 'delivered') {
        setProgress(100);
        setFirstStepText('Aceptada');
        setFirstIcon(faCheck);
      } else if (order.status === 'pending') {
        setProgress(0);
        setFirstStepText('Valorando');
        setFirstIcon(faClock);
      } else if (order.status === 'cancelled') {
        setProgress(0);
        if (order.order_confirmation === 'rejected') {
          setFirstStepText('Rechazada');
        } else {
          setFirstStepText('Cancelada');
        }
        setFirstIcon(faTimes);
      } else {
        setProgress(0);
        setFirstStepText('Valorando');
        setFirstIcon(faClock);
      }
    }

    return () => {
      if (progressInterval) clearInterval(progressInterval);
    };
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

  // Handle loading and error states
  if (isLoading) {
    return (
      <div className="order-confirmation-container">
        <p>Cargando detalles de la orden...</p>
      </div>
    );
  }

  if (error || !order || !order._id) {
    return (
      <div className="order-confirmation-container">
        <p>{error || 'No se encontraron detalles de la orden.'}</p>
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

      {order.status === 'cancelled' && (
        <div className="cancel-warning">
          <FontAwesomeIcon icon={faExclamationTriangle} className="warning-icon" />
          <h3>Orden Cancelada</h3>
          <p><strong>Motivo:</strong> {order.cancel_reason || 'No se proporcionó un motivo.'}</p>
        </div>
      )}

      <div className="order-status-card">
        <div className="status-timeline">
          <div
            className={`timeline-progress ${progress > 20 ? 'active' : ''}`}
            style={{ width: `${progress}%` }}
          ></div>
          <div className="timeline-steps">
            <div className={`timeline-step ${progress >= 20 ? 'active' : ''}`}>
              <div className="step-icon">
                <FontAwesomeIcon icon={firstIcon} />
              </div>
              <span>{firstStepText}</span>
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
          <p>{order.status}</p>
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
            <strong>{calculateEstimatedDuration()}</strong>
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