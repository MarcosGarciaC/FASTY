import React, { useState, useEffect, useRef } from 'react';
import './Orders.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faSearch, faTimes, faCheck, faUserTag, faInfoCircle, faCheckCircle, faTimesCircle, faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import { registerPlugin } from '@capacitor/core';

// Registrar el plugin de alarma
const Alarm = registerPlugin('Alarm');

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCancelled, setShowCancelled] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToReject, setOrderToReject] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState(new Set());
  const [refresh, setRefresh] = useState(0);
  const cafeteriaId = localStorage.getItem("cafeteria_id");
  const prevOrdersRef = useRef([]);

  const statusOptions = ['pending', 'delivered', 'completed', 'cancelled'];

  // Función para iniciar el servicio de alarma
  const startAlarmService = async () => {
    try {
      const result = await Alarm.startAlarmService();
      console.log('Servicio de alarma iniciado:', result);
    } catch (error) {
      console.error('Error al iniciar servicio de alarma:', error);
    }
  };

  // Función para detener el servicio de alarma
  const stopAlarmService = async () => {
    try {
      const result = await Alarm.stopAlarmService();
      console.log('Servicio de alarma detenido:', result);
    } catch (error) {
      console.error('Error al detener servicio de alarma:', error);
    }
  };

  // Función para reproducir la alarma
  const playAlarm = async () => {
    try {
      const result = await Alarm.playAlarm();
      console.log('Alarma reproducida:', result);
    } catch (error) {
      console.error('Error al reproducir alarma:', error);
    }
  };

  // Función para detener la alarma
  const stopAlarm = async () => {
    try {
      const result = await Alarm.stopAlarm();
      console.log('Alarma detenida:', result);
    } catch (error) {
      console.error('Error al detener alarma:', error);
    }
  };

  const getRoleName = (role) => {
    switch (role) {
      case 'student': return 'Estudiante';
      case 'professor': return 'Profesor';
      case 'admin_worker': return 'Personal Admin';
      default: return 'Cliente';
    }
  };

  const getOrderTypeName = (orderType) => {
    return orderType === 'local' ? 'En local' : orderType === 'out' ? 'Para llevar' : 'No especificado';
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pendiente';
      case 'delivered': return 'Entregado';
      case 'completed': return 'Completada';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  useEffect(() => {
    let intervalId;

    // Iniciar el servicio de alarma al cargar el componente
    startAlarmService();

    const fetchOrders = async () => {
      if (!cafeteriaId) {
        console.error('No se encontró cafeteriaId en localStorage');
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/cafeteria/${cafeteriaId}`);
        if (!res.ok) throw new Error(`Error en la API: ${res.status}`);
        const data = await res.json();
        if (data.success) {
          const updatedOrders = data.data.map(order => {
            if (order.status !== 'completed' && order.status !== 'delivered' && order.status !== 'cancelled') {
              const pickupTime = new Date(order.pickup_time);
              const now = new Date();
              if (pickupTime < now) {
                return { ...order, status: 'cancelled', updated: true };
              }
            }
            return order;
          }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

          // Detectar nuevas órdenes
          if (prevOrdersRef.current.length > 0) {
            const newOrders = updatedOrders.filter(
              o => !prevOrdersRef.current.some(p => p._id === o._id) &&
              o.status !== 'completed' &&
              o.status !== 'delivered' &&
              o.status !== 'cancelled'
            );
            
            if (newOrders.length > 0) {
              console.log('Nuevas órdenes detectadas:', newOrders.length);
              
              // Reproducir sonido en la web
              const audio = new Audio('/alarm.mp3');
              audio.play().catch(error => console.error('Error al reproducir el sonido:', error));
              setTimeout(() => {
                audio.pause();
                audio.currentTime = 0;
              }, 3000);
              
              // Activar alarma nativa a través de Capacitor
              playAlarm();
            }
          }

          setOrders(updatedOrders);
          prevOrdersRef.current = [...updatedOrders];
        } else {
          console.warn('Respuesta de la API sin éxito:', data.message);
        }
      } catch (error) {
        console.error('Error fetching orders:', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
    intervalId = setInterval(fetchOrders, 5000);

    return () => {
      if (intervalId) clearInterval(intervalId);
      // Detener el servicio de alarma al desmontar el componente
      stopAlarmService();
    };
  }, [cafeteriaId, refresh]);

  const updateOrderStatus = async (orderId, newStatus, reason = "") => {
    try {
      const body = { status: newStatus };
      if (reason) body.cancel_reason = reason;

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error(`Error al actualizar estado: ${res.status}`);
      const result = await res.json();
      if (result.success) {
        setOrders(prev =>
          prev.map(order =>
            order._id === orderId
              ? { ...order, status: newStatus, cancel_reason: reason, updated: true }
              : order
          ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        );

        setTimeout(() => {
          setOrders(prev =>
            prev.map(order =>
              order._id === orderId ? { ...order, updated: false } : order
            ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          );
        }, 1500);
      }
    } catch (error) {
      console.error("Error updating status:", error.message);
    }
  };

  const updateOrderConfirmation = async (orderId, confirmation) => {
    try {
      const body = {
        order_confirmation: confirmation,
        ...(confirmation === 'rejected' && {
          reject_reason: "Orden cancelada",
          status: 'cancelled',
          cancel_reason: "Orden cancelada",
        }),
      };

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/order/${orderId}/confirmation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error(`Error al actualizar confirmación: ${res.status}`);
      const result = await res.json();
      if (result.success) {
        setOrders(prev =>
          prev.map(order =>
            order._id === orderId
              ? {
                ...order,
                order_confirmation: confirmation,
                status: confirmation === 'accepted' ? 'preparing' : 'cancelled',
                cancel_reason: confirmation === 'rejected' ? "Orden cancelada" : order.cancel_reason,
                updated: true,
              }
              : order
          ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        );

        setTimeout(() => {
          setOrders(prev =>
            prev.map(order =>
              order._id === orderId ? { ...order, updated: false } : order
            ).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          );
        }, 1500);
      }
    } catch (error) {
      console.error("Error updating confirmation:", error.message);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    if (newStatus === 'cancelled') {
      setOrderToCancel(orderId);
      setShowCancelModal(true);
      return;
    }
    await updateOrderStatus(orderId, newStatus);
  };

  const handleCancelOrder = async () => {
    if (cancelReason.trim() === "") {
      alert("Por favor ingrese una razón para cancelar la orden");
      return;
    }
    await updateOrderStatus(orderToCancel, 'cancelled', cancelReason);
    setShowCancelModal(false);
    setCancelReason("");
    setOrderToCancel(null);
  };

  const handleRejectOrder = async () => {
    await updateOrderConfirmation(orderToReject, 'rejected');
    setShowRejectModal(false);
    setOrderToReject(null);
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

  const renderOrder = (order) => {
    if (!order) return null;

    const createdAtRaw = order.created_at || '';
    const pickupTimeRaw = order.pickup_time || '';
    const createdAt = createdAtRaw ? new Date(createdAtRaw) : null;
    const pickupTime = pickupTimeRaw ? new Date(pickupTimeRaw) : null;

    const createdAtStr = createdAt && !isNaN(createdAt)
      ? createdAt.toLocaleString('es-CR', {
        timeZone: 'America/Costa_Rica',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      : 'Fecha no disponible';
    const pickupTimeStr = pickupTime && !isNaN(pickupTime)
      ? pickupTime.toLocaleString('es-CR', {
        timeZone: 'America/Costa_Rica',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      : 'Hora no disponible';

    const isAwaitingConfirmation = order.order_confirmation === null && order.status === 'pending';
    const isCompletedOrDelivered = order.status === 'completed' || order.status === 'delivered';
    const isExpanded = expandedOrders.has(order._id);
    const subtotal = order.items?.reduce((sum, item) => sum + (item.price * (item.quantity || 0)), 0) || 0;
    const packingFee = order.order_type === 'out' ? (order.total_amount - subtotal - order.items.reduce((sum, item) => sum + (item.additional_price * (item.quantity || 0)), 0)) || 0 : 0;

    if (isAwaitingConfirmation) {
      return (
        <div key={order._id} className={`order-item awaiting-confirmation ${order.updated ? 'updated' : ''}`}>
          <div className="order-header">
            <div className="order-meta">
              <span className="order-customer">{order.user_id?.full_name || 'Cliente'}</span>
              <span className="order-time">{pickupTimeStr}</span>
            </div>
            <div className="actions">
              <button
                className="expand-btn"
                onClick={() => {
                  const newExpanded = new Set(expandedOrders);
                  if (isExpanded) newExpanded.delete(order._id);
                  else newExpanded.add(order._id);
                  setExpandedOrders(newExpanded);
                }}
              >
                <FontAwesomeIcon icon={isExpanded ? faChevronUp : faChevronDown} />
              </button>
              <button
                className="accept-btn"
                onClick={() => updateOrderConfirmation(order._id, 'accepted')}
                translate="yes"
              >
                <FontAwesomeIcon icon={faCheckCircle} /> Aceptar
              </button>
              <button
                className="reject-btn"
                onClick={() => {
                  setOrderToReject(order._id);
                  setShowRejectModal(true);
                }}
                translate="yes"
              >
                <FontAwesomeIcon icon={faTimesCircle} /> Rechazar
              </button>
            </div>
          </div>
          {isExpanded && order.items && (
            <div className="order-details active">
              <div className="order-items">
                {order.items.map((item, idx) => {
                  const itemTotal = (item.price + item.additional_price) * (item.quantity || 0);
                  return (
                    <div key={idx} className="order-item-row">
                      <div className="item-details">
                        <span>{item.food_id?.name || 'Producto'} × {item.quantity || 0}</span>
                        {item.selected_extras?.length > 0 && (
                          <div className="item-extras">
                            {item.selected_extras.map((extra, extraIdx) => (
                              <span key={extraIdx} className="extra-item">
                                + {extra.name} (C${extra.price.toFixed(2)})
                              </span>
                            ))}
                          </div>
                        )}
                        {item.bastimento && (
                          <span className="extra-item">+ Bastimento: {item.bastimento} (C${item.additional_price.toFixed(2)})</span>
                        )}
                        {item.special_instructions && (
                          <div className="special-instructions">
                            <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                            <span>{item.special_instructions}</span>
                          </div>
                        )}
                      </div>
                      <span translate="no">
                        <span className="currency-symbol" translate="no">C$</span>
                        {itemTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
              {order.feedback && order.feedback.trim() !== '' && (
                <div className="order-feedback">
                  <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                  <span translate="yes">
                    <strong style={{ color: '#e74c3c' }}>Descripción de la Orden:</strong>
                    <br />
                    {order.feedback}
                  </span>                
                </div>
              )}
            </div>
          )}
        </div>
      );
    } else if (isCompletedOrDelivered) {
      return (
        <div key={order._id} className={`order-item ${order.status} ${order.updated ? 'updated' : ''}`}>
          <div className="order-header">
            <div className="order-meta">
              <span className="order-number" translate="no">#{order.confirmation_code}</span>
              <div className="order-time">
                <span translate="yes">{createdAtStr}</span>
              </div>
            </div>
            <div className="actions">
              <button
                className="expand-btn"
                onClick={() => {
                  const newExpanded = new Set(expandedOrders);
                  if (isExpanded) newExpanded.delete(order._id);
                  else newExpanded.add(order._id);
                  setExpandedOrders(newExpanded);
                }}
              >
                <FontAwesomeIcon icon={isExpanded ? faChevronUp : faChevronDown} />
              </button>
              <div className="order-status">
                <select
                  value={order.status}
                  onChange={(e) => handleStatusChange(order._id, e.target.value)}
                  disabled={order.status === 'delivered' || order.status === 'cancelled'}
                >
                  {statusOptions.map(status => (
                    <option key={status} value={status} translate="yes">
                      {getStatusText(status)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          {isExpanded && order.items && (
            <div className="order-details active">
              <div className="order-meta">
                <div className="customer-info">
                  <span className="order-customer">{order.user_id?.full_name || 'Cliente'}</span>
                  {order.user_id?.role ? (
                    <span className={`customer-role ${order.user_id.role}`}>
                      <FontAwesomeIcon icon={faUserTag} size="xs" />
                      <span translate="yes">{getRoleName(order.user_id.role)}</span>
                    </span>
                  ) : (
                    <span className="customer-role unknown">
                      <FontAwesomeIcon icon={faUserTag} size="xs" />
                      <span translate="yes">Cliente</span>
                    </span>
                  )}
                  <span className="order-type">
                    <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                    <span translate="yes">{getOrderTypeName(order.order_type)}</span>
                  </span>
                </div>
                {order.status === 'cancelled' && (
                  <div className="cancel-reason">
                    <FontAwesomeIcon icon={faInfoCircle} className="cancel-icon" />
                    <strong translate="yes">Motivo de cancelación:</strong> <span>{order.cancel_reason || 'No especificado'}</span>
                  </div>
                )}
              </div>
              <div className="order-items">
                {order.items.map((item, idx) => {
                  const itemTotal = (item.price + item.additional_price) * (item.quantity || 0);
                  return (
                    <div key={idx} className="order-item-row">
                      <div className="item-details">
                        <span>{item.food_id?.name || 'Producto'} × {item.quantity || 0}</span>
                        {item.selected_extras?.length > 0 && (
                          <div className="item-extras">
                            {item.selected_extras.map((extra, extraIdx) => (
                              <span key={extraIdx} className="extra-item">
                                + {extra.name} (C${extra.price.toFixed(2)})
                              </span>
                            ))}
                          </div>
                        )}
                        {item.bastimento && (
                          <span className="extra-item">+ Bastimento: {item.bastimento} (C${item.additional_price.toFixed(2)})</span>
                        )}
                        {item.special_instructions && (
                          <div className="special-instructions">
                            <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                            <span>{item.special_instructions}</span>
                          </div>
                        )}
                      </div>
                      <span translate="no">
                        <span className="currency-symbol" translate="no">C$</span>
                        {itemTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
                {order.order_type === 'out' && (
                  <div className="order-item-row">
                    <span style={{ fontFamily: 'Arial, sans-serif' }} translate="yes">
                      Costo por empaque
                    </span>
                    <span translate="no">
                      <span className="currency-symbol" translate="no">C$</span>
                      {packingFee.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
              {order.feedback && order.feedback.trim() !== '' && (
                <div className="order-feedback">
                  <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                  <span translate="yes">
                    <strong style={{ color: '#e74c3c' }}>Descripción de la Orden:</strong>
                    <br />
                    {order.feedback}
                  </span>                
                </div>
              )}
              <div className="order-footer">
                <div className="order-total" translate="yes">
                  Total: <span translate="no">
                    <span className="currency-symbol" translate="no">C$</span>
                    {order.total_amount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    } else {
      return (
        <div key={order._id} className={`order-item ${order.status} ${order.updated ? 'updated' : ''}`}>
          <div className="order-header">
            <div className="order-meta">
              <span className="order-number" translate="no">#{order.confirmation_code}</span>
              <div className="customer-info">
                <span className="order-customer">{order.user_id?.full_name || 'Cliente'}</span>
                {order.user_id?.role ? (
                  <span className={`customer-role ${order.user_id.role}`}>
                    <FontAwesomeIcon icon={faUserTag} size="xs" />
                    <span translate="yes">{getRoleName(order.user_id.role)}</span>
                  </span>
                ) : (
                  <span className="customer-role unknown">
                    <FontAwesomeIcon icon={faUserTag} size="xs" />
                    <span translate="yes">Cliente</span>
                  </span>
                )}
                <span className="order-type">
                  <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                  <span translate="yes">{getOrderTypeName(order.order_type)}</span>
                </span>
              </div>
              {order.status === 'cancelled' && (
                <div className="cancel-reason">
                  <FontAwesomeIcon icon={faInfoCircle} className="cancel-icon" />
                  <strong translate="yes">Motivo de cancelación:</strong> <span>{order.cancel_reason || 'No especificado'}</span>
                </div>
              )}
            </div>
            <div className="order-time">
              <span translate="yes">{createdAtStr}</span>
              <span translate="yes">{pickupTimeStr}</span>
              <span className="time-remaining" translate="yes">{getTimeRemaining(order.pickup_time)}</span>
            </div>
            <div className="actions">
              <button
                className="expand-btn"
                onClick={() => {
                  const newExpanded = new Set(expandedOrders);
                  if (isExpanded) newExpanded.delete(order._id);
                  else newExpanded.add(order._id);
                  setExpandedOrders(newExpanded);
                }}
              >
                <FontAwesomeIcon icon={isExpanded ? faChevronUp : faChevronDown} />
              </button>
              <div className="order-status">
                <select
                  value={order.status}
                  onChange={(e) => handleStatusChange(order._id, e.target.value)}
                  disabled={order.status === 'delivered' || order.status === 'cancelled'}
                >
                  {statusOptions.map(status => (
                    <option key={status} value={status} translate="yes">
                      {getStatusText(status)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          {isExpanded && order.items && (
            <div className="order-details active">
              <div className="order-items">
                {order.items.map((item, idx) => {
                  const itemTotal = (item.price + item.additional_price) * (item.quantity || 0);
                  return (
                    <div key={idx} className="order-item-row">
                      <div className="item-details">
                        <span>{item.food_id?.name || 'Producto'} × {item.quantity || 0}</span>
                        {item.selected_extras?.length > 0 && (
                          <div className="item-extras">
                            {item.selected_extras.map((extra, extraIdx) => (
                              <span key={extraIdx} className="extra-item">
                                + {extra.name} (C${extra.price.toFixed(2)})
                              </span>
                            ))}
                          </div>
                        )}
                        {item.bastimento && (
                          <span className="extra-item">+ Bastimento: {item.bastimento} (C${item.additional_price.toFixed(2)})</span>
                        )}
                        {item.special_instructions && (
                          <div className="special-instructions">
                            <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                            <span>{item.special_instructions}</span>
                          </div>
                        )}
                      </div>
                      <span translate="no">
                        <span className="currency-symbol" translate="no">C$</span>
                        {itemTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
                {order.order_type === 'out' && packingFee > 0 && (
                  <div className="order-item-row">
                    <span style={{ fontFamily: 'Arial, sans-serif' }} translate="yes">
                      Costo por empaque
                    </span>
                    <span translate="no">
                      <span className="currency-symbol" translate="no">C$</span>
                      {packingFee.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
              {order.feedback && order.feedback.trim() !== '' && (
                <div className="order-feedback">
                  <FontAwesomeIcon icon={faInfoCircle} size="xs" />
                  <span translate="yes">
                    <strong style={{ color: '#e74c3c' }}>Descripción de la Orden:</strong>
                    <br />
                    {order.feedback}
                  </span>                
                </div>
              )}
              <div className="order-footer">
                <div className="order-total" translate="yes">
                  Total: <span translate="no">
                    <span className="currency-symbol" translate="no">C$</span>
                    {order.total_amount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }
  };

  if (loading) return <div className="loading" translate="yes">Cargando órdenes...</div>;
  if (!cafeteriaId) return <div className="error" translate="yes">No se encontró el ID de la cafetería. Verifica localStorage.</div>;

  const filteredOrders = orders.filter(order => {
    const search = searchTerm.toLowerCase();
    return (
      order.confirmation_code?.toLowerCase().includes(search) ||
      order.user_id?.full_name?.toLowerCase().includes(search) ||
      (order.status === 'cancelled' && order.cancel_reason?.toLowerCase().includes(search)) ||
      getOrderTypeName(order.order_type).toLowerCase().includes(search)
    );
  });

  const pendingOrders = filteredOrders.filter(order => order.status !== 'completed' && order.status !== 'delivered' && order.status !== 'cancelled');
  const completedOrders = filteredOrders.filter(order => order.status === 'completed' || order.status === 'delivered');
  const cancelledOrders = filteredOrders.filter(order => order.status === 'cancelled');

  return (
    <div className="orders-container">
      {showCancelModal && (
        <div className="cancel-modal-overlay">
          <div className="cancel-modal">
            <h3 translate="yes">Cancelar Orden</h3>
            <p translate="yes">Por favor ingrese la razón de cancelación:</p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ej: Producto no disponible, tiempo de espera excedido..."
              rows={3}
              className="cancel-reason-input"
              translate="yes"
            />
            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setCancelReason("");
                  setOrderToCancel(null);
                }}
                className="cancel-btn"
                translate="yes"
              >
                <FontAwesomeIcon icon={faTimes} /> Cancelar
              </button>
              <button
                onClick={handleCancelOrder}
                className="confirm-btn"
                translate="yes"
              >
                <FontAwesomeIcon icon={faCheck} /> Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="reject-modal-overlay">
          <div className="reject-modal">
            <h3 translate="yes">Rechazar Orden</h3>
            <p translate="yes">¿Estás seguro que deseas rechazar esta orden?</p>
            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setOrderToReject(null);
                }}
                className="cancel-btn"
                translate="yes"
              >
                <FontAwesomeIcon icon={faTimes} /> Cancelar
              </button>
              <button
                onClick={handleRejectOrder}
                className="confirm-btn"
                translate="yes"
              >
                <FontAwesomeIcon icon={faCheck} /> Confirmar Rechazo
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="orders-header">
        <h1 translate="yes">Órdenes</h1>
        <div className="header-controls">
          <div className="search-bar">
            <FontAwesomeIcon icon={faSearch} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por nombre, código, motivo o tipo"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              translate="yes"
            />
          </div>
          <button
            className="toggle-cancelled-btn"
            onClick={() => setShowCancelled(!showCancelled)}
            translate="yes"
          >
            <FontAwesomeIcon icon={faTrash} className="toggle-icon" />
            {showCancelled ? 'Mostrar Activos' : 'Mostrar Cancelados'} ({cancelledOrders.length})
          </button>
          <button onClick={() => setRefresh(prev => prev + 1)} className="refresh-btn" translate="yes">
            Recargar
          </button>
          <div className="refresh-info" translate="yes">Actualizando cada 5 segundos</div>
        </div>
      </header>

      {showCancelled ? (
        <section className="orders-section">
          <h2 translate="yes">Cancelados ({cancelledOrders.length})</h2>
          {cancelledOrders.length > 0 ? (
            <div className="orders-list">
              {cancelledOrders.map(renderOrder)}
            </div>
          ) : (
            <div className="empty-state" translate="yes">No hay órdenes canceladas</div>
          )}
        </section>
      ) : (
        <>
          <section className="orders-section">
            <h2 translate="yes">Pendientes ({pendingOrders.length})</h2>
            {pendingOrders.length > 0 ? (
              <div className="orders-list">
                {pendingOrders.map(renderOrder)}
              </div>
            ) : (
              <div className="empty-state" translate="yes">No hay órdenes pendientes</div>
            )}
          </section>

          <section className="orders-section">
            <h2 translate="yes">Completadas ({completedOrders.length})</h2>
            {completedOrders.length > 0 ? (
              <div className="orders-list">
                {completedOrders.map(renderOrder)}
              </div>
            ) : (
              <div className="empty-state" translate="yes">No hay órdenes completadas</div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Orders;