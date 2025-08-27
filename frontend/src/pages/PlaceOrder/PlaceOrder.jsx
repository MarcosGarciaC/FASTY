import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './PlaceOrder.css';

const PlaceOrder = () => {
  const navigate = useNavigate();
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://fasty-backend.onrender.com';
  
  const [order, setOrder] = useState({
    user_id: '688cdd41d37361d661fd7322',
    cafeteria_id: '6892d2c409ba20f2b6ea6f60',
    items: [],
    total_amount: 0,
    pickup_time: '',
    payment_method: 'cash',
    order_type: 'local',
    confirmation_code: ''
  });
  const [foods, setFoods] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);

  // Cargar comidas disponibles
  useEffect(() => {
    const fetchFoods = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/food`, {
          params: { cafeteria_id: order.cafeteria_id },
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.data.success) {
          setFoods(response.data.data);
        } else {
          throw new Error(response.data.message || 'Error al cargar las comidas');
        }
      } catch (err) {
        console.error('Error fetching foods:', err);
        setError(
          err.response?.status === 404
            ? 'No se encontraron comidas para esta cafetería'
            : err.response?.data?.message || 'Error al cargar las comidas disponibles'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchFoods();
  }, [order.cafeteria_id]);

  // Manejar cambios en los inputs del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setOrder((prev) => ({ ...prev, [name]: value }));
  };

  // Agregar ítem al pedido
  const addItem = (food) => {
    const newItem = {
      food_id: food._id,
      quantity: 1,
      price: food.price,
      special_instructions: '',
      bastimento: '',
      additional_price: 0,
      selected_extras: []
    };
    setOrder((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
      total_amount: calculateTotal([...prev.items, newItem])
    }));
  };

  // Calcular total_amount
  const calculateTotal = (items) => {
    return items.reduce((total, item) => {
      const itemTotal =
        item.quantity *
        (item.price +
          (item.selected_extras || []).reduce((sum, extra) => sum + extra.price, 0));
      return total + itemTotal;
    }, 0);
  };

  // Actualizar ítem
  const updateItem = (index, field, value) => {
    setOrder((prev) => {
      const updatedItems = [...prev.items];
      updatedItems[index] = { ...updatedItems[index], [field]: value };

      if (field === 'bastimento') {
        updatedItems[index].additional_price = 0;
      }

      return {
        ...prev,
        items: updatedItems,
        total_amount: calculateTotal(updatedItems)
      };
    });
  };

  // Manejar selección de extras
  const toggleExtra = (index, extra) => {
    setOrder((prev) => {
      const updatedItems = [...prev.items];
      const item = updatedItems[index];
      const extraIndex = item.selected_extras.findIndex((e) => e.name === extra.name);

      if (extraIndex >= 0) {
        item.selected_extras.splice(extraIndex, 1);
      } else {
        item.selected_extras.push({ name: extra.name, price: extra.additional_price });
      }

      return {
        ...prev,
        items: updatedItems,
        total_amount: calculateTotal(updatedItems)
      };
    });
  };

  // Generar código de confirmación
  const generateConfirmationCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  // Enviar el pedido
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const confirmation_code = order.confirmation_code || generateConfirmationCode();
      const payload = {
        ...order,
        confirmation_code,
        items: order.items.map((item) => ({
          food_id: item.food_id,
          quantity: item.quantity,
          price: item.price,
          special_instructions: item.special_instructions,
          bastimento: item.bastimento || undefined,
          additional_price: 0,
          selected_extras: item.selected_extras
        })),
        pickup_time: new Date().toISOString()
      };

      console.log('Enviando orden:', JSON.stringify(payload, null, 2));

      const response = await axios.post(
        `${API_BASE_URL}/api/order/create`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      setSuccess('Orden creada exitosamente');
      setTimeout(() => {
        navigate('/order-confirmation', { state: { order: response.data.data } });
      }, 2000);
    } catch (err) {
      console.error('Error realizando la orden:', err);
      setError(
        err.response?.data?.message || 'Error al realizar la orden. Por favor, intenta de nuevo.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="place-order">
      <div className="place-order-left">
        <h2 className="title">Realizar Pedido</h2>
        {loading && (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Cargando comidas...</p>
          </div>
        )}
        {success && (
          <div className="success-container">
            <div className="success-checkmark">✔</div>
            <p>{success}</p>
          </div>
        )}
        {error && (
          <div className="error-message">
            <h2>Error</h2>
            <p>{error}</p>
            <button className="retry-btn" onClick={() => setError(null)}>
              Reintentar
            </button>
          </div>
        )}
        {!loading && !success && !error && (
          <form onSubmit={handleSubmit}>
            <h3>Selecciona tus comidas</h3>
            {foods.length === 0 && <p>No hay comidas disponibles</p>}
            {foods.map((food) => (
              <div key={food._id} className="cart-total-details">
                <p>{food.name} - C${food.price.toFixed(2)}</p>
                <button type="button" onClick={() => addItem(food)}>
                  Agregar
                </button>
              </div>
            ))}

            {order.items.length > 0 && (
              <>
                <h3>Tus ítems</h3>
                {order.items.map((item, index) => {
                  const food = foods.find((f) => f._id === item.food_id);
                  return (
                    <div key={index} className="cart-total-details-container">
                      <div className="cart-total-details">
                        <p><b>{food?.name || 'Comida no disponible'}</b></p>
                      </div>
                      <div className="multi-fields">
                        <label>
                          Cantidad:
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
                          />
                        </label>
                        {food?.bastimentos?.length > 0 && (
                          <label>
                            Bastimento:
                            <select
                              value={item.bastimento}
                              onChange={(e) => updateItem(index, 'bastimento', e.target.value)}
                            >
                              <option value="">Sin bastimento</option>
                              {food.bastimentos
                                .filter((b) => b.is_available)
                                .map((b) => (
                                  <option key={b.name} value={b.name}>
                                    {b.name}
                                  </option>
                                ))}
                            </select>
                          </label>
                        )}
                      </div>
                      {food?.extras?.length > 0 && (
                        <div>
                          <h5>Extras:</h5>
                          <div className="multi-fields">
                            {food.extras
                              .filter((e) => e.is_available)
                              .map((extra) => (
                                <label key={extra.name}>
                                  <input
                                    type="checkbox"
                                    checked={item.selected_extras.some((e) => e.name === extra.name)}
                                    onChange={() => toggleExtra(index, extra)}
                                  />
                                  {extra.name} (+C${extra.additional_price.toFixed(2)})
                                </label>
                              ))}
                          </div>
                        </div>
                      )}
                      <label>
                        Instrucciones especiales:
                        <textarea
                          value={item.special_instructions}
                          onChange={(e) => updateItem(index, 'special_instructions', e.target.value)}
                        />
                      </label>
                    </div>
                  );
                })}
                <hr />
                <label>
                  Método de pago:
                  <select
                    name="payment_method"
                    value={order.payment_method}
                    onChange={handleInputChange}
                  >
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                  </select>
                </label>
              </>
            )}
            <button
              type="submit"
              className="checkout-btn"
              disabled={loading || order.items.length === 0}
            >
              {loading ? 'Enviando...' : 'Realizar Pedido'}
            </button>
          </form>
        )}
      </div>
      <div className="place-order-right">
        <div className="cart-total">
          <h2>Resumen del Pedido</h2>
          {order.items.map((item, index) => {
            const food = foods.find((f) => f._id === item.food_id);
            const itemTotal =
              item.quantity *
              (item.price +
                (item.selected_extras || []).reduce((sum, extra) => sum + extra.price, 0));
            return (
              <div key={index} className="cart-total-details">
                <p>
                  {food?.name || 'Comida no disponible'} x {item.quantity}
                  {item.bastimento && ` (Bastimento: ${item.bastimento})`}
                  {item.selected_extras.length > 0 &&
                    ` (Extras: ${item.selected_extras.map((e) => e.name).join(', ')})`}
                </p>
                <b>C${itemTotal.toFixed(2)}</b>
              </div>
            );
          })}
          <hr />
          <div className="cart-total-details">
            <p><b>Total</b></p>
            <b>C${order.total_amount.toFixed(2)}</b>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaceOrder;