import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import axios from 'axios';
import Select from 'react-select';
import './Promo.css';

const Promo = () => {
  const { auth } = useContext(AuthContext);
  const [foods, setFoods] = useState([]);
  const [filteredFoods, setFilteredFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingFoodId, setEditingFoodId] = useState(null);
  const [editForm, setEditForm] = useState({ discount_percentage: '', public_discount_goal: [] });
  const [filter, setFilter] = useState({ value: 'active', label: 'Activas' });
  const [showAddPromoForm, setShowAddPromoForm] = useState(false);
  const [addPromoForm, setAddPromoForm] = useState({
    promoType: 'single',
    foodIds: [],
    category: null,
    discount_percentage: '',
    public_discount_goal: [],
  });

  const goalOptions = [
    { value: 'student', label: 'Estudiante' },
    { value: 'professor', label: 'Profesor' },
    { value: 'admin_worker', label: 'Personal Administrativo' },
  ];

  const filterOptions = [
    { value: 'active', label: 'Activas' },
    { value: 'inactive', label: 'Inactivas' },
  ];

  const categoryOptions = [
    { value: 'Almuerzo', label: 'Almuerzo' },
    { value: 'Bebida', label: 'Bebida' },
    { value: 'Snack', label: 'Snack' },
    { value: 'Reposteria', label: 'Reposteria' },
  ];

  const foodOptions = foods.map(food => ({
    value: food._id,
    label: food.name,
  }));

  const fetchFoods = async () => {
    const cafeteria_id = localStorage.getItem('cafeteria_id');
    if (!cafeteria_id || !auth.isAuthenticated) {
      setError('No se encontró el ID de la cafetería o no estás autenticado');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/food/discounts/${cafeteria_id}`, {
        headers: { Authorization: `Bearer ${auth.token}` },
      });

      if (response.data.success) {
        setFoods(response.data.data);
        filterFoods(response.data.data, filter.value);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(`Error al cargar las promociones: ${err.message}`);
      console.error('Fetch Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterFoods = (foods, filterValue) => {
    const filtered = foods.filter(food => 
      filterValue === 'active' ? food.is_discount_available : !food.is_discount_available
    );
    setFilteredFoods(filtered);
  };

  const handleFilterChange = (selectedOption) => {
    setFilter(selectedOption);
    filterFoods(foods, selectedOption.value);
  };

  const toggleDiscountAvailability = async (foodId, currentStatus) => {
    if (!window.confirm(`¿Estás seguro de ${currentStatus ? 'desactivar' : 'activar'} esta promoción?`)) {
      return;
    }

    try {
      const response = await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/food/update-discount`, {
        id: foodId,
        is_discount_available: !currentStatus,
      }, {
        headers: { Authorization: `Bearer ${auth.token}` },
      });

      if (response.data.success) {
        const updatedFoods = foods.map(food => 
          food._id === foodId ? { ...food, is_discount_available: !currentStatus } : food
        );
        setFoods(updatedFoods);
        filterFoods(updatedFoods, filter.value);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(`Error al actualizar la promoción: ${err.message}`);
      console.error('Toggle Error:', err);
    }
  };

  const handleEditClick = (food) => {
    setEditingFoodId(food._id);
    setEditForm({
      discount_percentage: food.discount_percentage || '',
      public_discount_goal: food.public_discount_goal 
        ? food.public_discount_goal.map(goal => goalOptions.find(opt => opt.value === goal))
        : [],
    });
  };

  const handleEditSubmit = async (foodId) => {
    const discount = parseFloat(editForm.discount_percentage);
    if (isNaN(discount) || discount < 0 || discount > 100) {
      setError('El porcentaje de descuento debe ser un número entre 0 y 100');
      return;
    }

    try {
      const response = await axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/food/update-discount`, {
        id: foodId,
        discount_percentage: discount,
        public_discount_goal: editForm.public_discount_goal.map(opt => opt.value),
      }, {
        headers: { Authorization: `Bearer ${auth.token}` },
      });

      if (response.data.success) {
        const updatedFoods = foods.map(food => 
          food._id === foodId 
            ? { ...food, discount_percentage: discount, public_discount_goal: editForm.public_discount_goal.map(opt => opt.value) }
            : food
        );
        setFoods(updatedFoods);
        filterFoods(updatedFoods, filter.value);
        setEditingFoodId(null);
        setEditForm({ discount_percentage: '', public_discount_goal: [] });
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(`Error al actualizar la promoción: ${err.message}`);
      console.error('Edit Error:', err);
    }
  };

  const handleAddPromoSubmit = async () => {
    const discount = parseFloat(addPromoForm.discount_percentage);
    if (isNaN(discount) || discount < 0 || discount > 100) {
      setError('El porcentaje de descuento debe ser un número entre 0 y 100');
      return;
    }

    try {
      let foodIds = [];
      if (addPromoForm.promoType === 'single' || addPromoForm.promoType === 'multiple') {
        foodIds = addPromoForm.foodIds.map(opt => opt.value);
      } else if (addPromoForm.promoType === 'category') {
        foodIds = foods
          .filter(food => food.category === addPromoForm.category?.value)
          .map(food => food._id);
      }

      if (foodIds.length === 0) {
        setError('Debe seleccionar al menos una comida o categoría');
        return;
      }

      const updatePromises = foodIds.map(foodId =>
        axios.put(`${import.meta.env.VITE_API_BASE_URL}/api/food/update-discount`, {
          id: foodId,
          discount_percentage: discount,
          is_discount_available: true,
          public_discount_goal: addPromoForm.public_discount_goal.map(opt => opt.value),
        }, {
          headers: { Authorization: `Bearer ${auth.token}` },
        })
      );

      const responses = await Promise.all(updatePromises);
      const allSuccessful = responses.every(res => res.data.success);

      if (allSuccessful) {
        const updatedFoods = foods.map(food => {
          if (foodIds.includes(food._id)) {
            return {
              ...food,
              discount_percentage: discount,
              is_discount_available: true,
              public_discount_goal: addPromoForm.public_discount_goal.map(opt => opt.value),
            };
          }
          return food;
        });
        setFoods(updatedFoods);
        filterFoods(updatedFoods, filter.value);
        setShowAddPromoForm(false);
        setAddPromoForm({
          promoType: 'single',
          foodIds: [],
          category: null,
          discount_percentage: '',
          public_discount_goal: [],
        });
      } else {
        setError('Error al aplicar la promoción a algunas comidas');
      }
    } catch (err) {
      setError(`Error al crear la promoción: ${err.message}`);
      console.error('Add Promo Error:', err);
    }
  };

  useEffect(() => {
    fetchFoods();
  }, [auth]);

  if (!auth.isAuthenticated || !['admin', 'cafeteria_owner'].includes(auth.user?.role)) {
    return <div className="error-message">No tienes permiso para ver esta página</div>;
  }

  return (
    <div className="promo-container">
      <div className="promo-header">
        <h2>Promociones</h2>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Select
            options={filterOptions}
            value={filter}
            onChange={handleFilterChange}
            placeholder="Filtrar promociones"
            className="filter-select"
            classNamePrefix="select"
          />
          <button
            className="edit-btn"
            onClick={() => setShowAddPromoForm(true)}
          >
            Agregar Promoción
          </button>
        </div>
      </div>

      {showAddPromoForm && (
        <div className="edit-form" style={{ backgroundColor: 'var(--white)', marginBottom: '2rem' }}>
          <h3>Crear Nueva Promoción</h3>
          <Select
            options={[
              { value: 'single', label: 'Comida Individual' },
              { value: 'category', label: 'Por Categoría' },
              { value: 'multiple', label: 'Múltiples Comidas' },
            ]}
            value={{ value: addPromoForm.promoType, label: addPromoForm.promoType === 'single' ? 'Comida Individual' : addPromoForm.promoType === 'category' ? 'Por Categoría' : 'Múltiples Comidas' }}
            onChange={(selected) => setAddPromoForm({ ...addPromoForm, promoType: selected.value, foodIds: [], category: null })}
            placeholder="Tipo de promoción"
            className="edit-select"
            classNamePrefix="select"
          />
          {addPromoForm.promoType === 'single' && (
            <Select
              options={foodOptions}
              value={addPromoForm.foodIds}
              onChange={(selected) => setAddPromoForm({ ...addPromoForm, foodIds: [selected] })}
              placeholder="Seleccionar comida"
              className="edit-select"
              classNamePrefix="select"
            />
          )}
          {addPromoForm.promoType === 'multiple' && (
            <Select
              isMulti
              options={foodOptions}
              value={addPromoForm.foodIds}
              onChange={(selected) => setAddPromoForm({ ...addPromoForm, foodIds: selected })}
              placeholder="Seleccionar comidas"
              className="edit-select"
              classNamePrefix="select"
            />
          )}
          {addPromoForm.promoType === 'category' && (
            <Select
              options={categoryOptions}
              value={addPromoForm.category}
              onChange={(selected) => setAddPromoForm({ ...addPromoForm, category: selected })}
              placeholder="Seleccionar categoría"
              className="edit-select"
              classNamePrefix="select"
            />
          )}
          <input
            type="number"
            value={addPromoForm.discount_percentage}
            onChange={(e) => setAddPromoForm({ ...addPromoForm, discount_percentage: e.target.value })}
            placeholder="Porcentaje de descuento"
            min="0"
            max="100"
            className="edit-input"
          />
          <Select
            isMulti
            options={goalOptions}
            value={addPromoForm.public_discount_goal}
            onChange={(selected) => setAddPromoForm({ ...addPromoForm, public_discount_goal: selected })}
            placeholder="Seleccionar objetivos"
            className="edit-select"
            classNamePrefix="select"
          />
          <div className="form-actions">
            <button
              className="save-btn"
              onClick={handleAddPromoSubmit}
            >
              Guardar Promoción
            </button>
            <button
              className="cancel-btn"
              onClick={() => setShowAddPromoForm(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading">Cargando promociones...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : filteredFoods.length === 0 ? (
        <p className="no-promos">No hay promociones {filter.value === 'active' ? 'activas' : 'inactivas'} disponibles.</p>
      ) : (
        <div className="promo-grid">
          {filteredFoods.map((food) => (
            <div key={food._id} className="promo-card">
              <div className="promo-highlight">
                <span className="discount-percentage">{food.discount_percentage}% OFF</span>
                <span className="promo-status">
                  {food.is_discount_available ? 'Activa' : 'Inactiva'}
                </span>
              </div>
              <div className="food-info">
                <img src={food.image} alt={food.name} className="food-image" />
                <div className="food-details">
                  <span className="food-name">{food.name}</span>
                  {food.public_discount_goal && food.public_discount_goal.length > 0 && (
                    <span className="discount-goals">
                      Objetivos: {food.public_discount_goal.join(', ')}
                    </span>
                  )}
                </div>
              </div>
              <div className="promo-actions">
                <button
                  className={`toggle-btn ${food.is_discount_available ? 'deactivate' : 'activate'}`}
                  onClick={() => toggleDiscountAvailability(food._id, food.is_discount_available)}
                >
                  {food.is_discount_available ? 'Desactivar' : 'Activar'}
                </button>
                <button
                  className="edit-btn"
                  onClick={() => handleEditClick(food)}
                >
                  Editar
                </button>
              </div>
              {editingFoodId === food._id && (
                <div className="edit-form">
                  <input
                    type="number"
                    value={editForm.discount_percentage}
                    onChange={(e) => setEditForm({ ...editForm, discount_percentage: e.target.value })}
                    placeholder="Porcentaje de descuento"
                    min="0"
                    max="100"
                    className="edit-input"
                  />
                  <Select
                    isMulti
                    options={goalOptions}
                    value={editForm.public_discount_goal}
                    onChange={(selected) => setEditForm({ ...editForm, public_discount_goal: selected })}
                    placeholder="Seleccionar objetivos"
                    className="edit-select"
                    classNamePrefix="select"
                  />
                  <div className="form-actions">
                    <button
                      className="save-btn"
                      onClick={() => handleEditSubmit(food._id)}
                    >
                      Guardar
                    </button>
                    <button
                      className="cancel-btn"
                      onClick={() => setEditingFoodId(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Promo;