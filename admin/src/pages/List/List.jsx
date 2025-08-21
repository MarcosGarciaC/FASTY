import React, { useEffect, useState } from 'react';
import './List.css';
import axios from "axios";
import { toast } from "react-toastify";

const List = ({ url }) => {
  const [list, setList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [errors, setErrors] = useState({});
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const userType = localStorage.getItem("userType");

  useEffect(() => {
    fetchList();
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchList = async () => {
    let cafeteriaId;

    if (userType === "employee") {
      cafeteriaId = localStorage.getItem("cafeteria_id");
      if (!cafeteriaId) {
        return toast.error("Cafeteria ID not found in local storage", { toastId: 'cafeteria_id_error' });
      }
    } else {
      const userId = localStorage.getItem("user_id");
      if (!userId) {
        return toast.error("User ID not found", { toastId: 'user_id_error' });
      }
      try {
        const caf = await axios.get(`${url}/api/cafetin/by-owner/${userId}`);
        if (!caf.data.success) {
          return toast.error("Cafeteria not found", { toastId: 'cafeteria_not_found' });
        }
        cafeteriaId = caf.data.data._id;
        localStorage.setItem("cafeteria_id", cafeteriaId);
      } catch (e) {
        return toast.error("Error fetching cafeteria", { toastId: 'fetch_cafeteria_error' });
      }
    }

    try {
      const foods = await axios.get(`${url}/api/food/list/by-cafeteria/${cafeteriaId}`);
      if (foods.data.success) {
        setList(foods.data.data);
      } else {
        toast.error("Error loading foods", { toastId: 'load_foods_error' });
      }
    } catch (e) {
      toast.error("Error loading foods", { toastId: 'load_foods_error' });
    }
  };

  const startEdit = (food) => {
    setEditingId(food._id);
    setFormData({
      ...food,
      ingredients: food.ingredients.join(", "),
      is_available: food.is_available,
      is_menu_of_the_day: food.is_menu_of_the_day,
      available_days: Array.isArray(food.available_days) ? food.available_days : [],
      bastimentos: food.bastimentos.length > 0 ? food.bastimentos : [{ name: '', additional_price: '' }],
    });
    setImageFile(null);
    setErrors({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({});
    setImageFile(null);
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 3 || formData.name.length > 100) {
      newErrors.name = 'Name must be between 3 and 100 characters';
    }

    if (formData.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }

    const price = Number(formData.price);
    if (!formData.price) {
      newErrors.price = 'Price is required';
    } else if (isNaN(price) || price <= 0) {
      newErrors.price = 'Price must be a positive number';
    }

    const validCategories = ['Desayuno', 'Almuerzo', 'Bebida', 'Ensalada', 'Reposteria', 'Combo', 'Otros','Miscelania'];
    if (!validCategories.includes(formData.category)) {
      newErrors.category = 'Invalid category selected';
    }

    if (formData.ingredients.length > 300) {
      newErrors.ingredients = 'Ingredients must be less than 300 characters';
    }

    const prepTime = Number(formData.preparation_time);
    if (!formData.preparation_time) {
      newErrors.preparation_time = 'Preparation time is required';
    } else if (isNaN(prepTime) || prepTime <= 0 || prepTime > 120) {
      newErrors.preparation_time = 'Preparation time must be between 1 and 120 minutes';
    }

    const quantity = Number(formData.daily_quantity);
    if (!formData.daily_quantity) {
      newErrors.daily_quantity = 'Daily quantity is required';
    } else if (isNaN(quantity) || quantity <= 0 || quantity > 1000) {
      newErrors.daily_quantity = 'Daily quantity must be between 1 and 1000';
    }

    if (formData.is_menu_of_the_day && formData.available_days.length === 0) {
      newErrors.available_days = 'Select at least one day for menu of the day';
    }

    // Validate bastimentos
    formData.bastimentos.forEach((bastimento, index) => {
      if (bastimento.name.trim()) {
        if (bastimento.name.length < 2 || bastimento.name.length > 50) {
          newErrors[`bastimento_name_${index}`] = 'Bastimento name must be between 2 and 50 characters';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveEdit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form', { toastId: 'form_validation_error' });
      return;
    }

    try {
      const fd = new FormData();
      fd.append("id", formData._id);
      ["name", "category", "price", "description", "is_available", "preparation_time", "daily_quantity", "is_menu_of_the_day"].forEach(key => fd.append(key, formData[key]));
      fd.append("ingredients", JSON.stringify(formData.ingredients.split(",").map(s => s.trim())));
      fd.append("available_days", formData.is_menu_of_the_day ? formData.available_days.join(",") : "");
      const validBastimentos = formData.bastimentos
        .filter((b) => b.name.trim())
        .map((b) => ({
          name: b.name,
          additional_price: Number(b.additional_price) || 0,
        }));
      fd.append("bastimentos", JSON.stringify(validBastimentos));
      if (imageFile) fd.append("image", imageFile);

      const res = await axios.put(`${url}/api/food/update`, fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      if (res.data.success) {
        toast.success(res.data.message, { toastId: 'update_food_success' });
        cancelEdit();
        fetchList();
      } else {
        toast.error("Error updating food", { toastId: 'update_food_error' });
      }
    } catch (e) {
      toast.error("Error updating food", { toastId: 'update_food_error' });
    }
  };

  const removeFood = async (id) => {
    const confirmed = window.confirm("¿Estás seguro que deseas eliminar este producto?");
    if (!confirmed) return;

    try {
      const res = await axios.post(`${url}/api/food/remove`, { id });
      if (res.data.success) {
        toast.success(res.data.message, { toastId: 'delete_food_success' });
        fetchList();
      } else {
        toast.error("Error deleting food", { toastId: 'delete_food_error' });
      }
    } catch (e) {
      toast.error("Error deleting food", { toastId: 'delete_food_error' });
    }
  };

  const handleChange = (e, key, index) => {
    const { value, type, checked } = e.target;
    if (key === 'price' && value < 0) {
      toast.error("El precio no puede ser negativo", { toastId: 'negative_price_error' });
      return;
    }
    if (key === 'available_days') {
      const selectedDays = Array.from(e.target.closest('.days-selection').querySelectorAll('input:checked'))
        .map(input => input.value);
      setFormData(prev => ({
        ...prev,
        available_days: selectedDays
      }));
    } else if (key.startsWith('bastimento_name_')) {
      const bastimentoIndex = index;
      const newBastimentos = [...formData.bastimentos];
      newBastimentos[bastimentoIndex] = {
        ...newBastimentos[bastimentoIndex],
        name: value,
      };
      setFormData(prev => ({ ...prev, bastimentos: newBastimentos }));
      setErrors(prev => ({ ...prev, [`bastimento_name_${bastimentoIndex}`]: '' }));
      // Add new bastimento field if the last one has a name
      if (bastimentoIndex === formData.bastimentos.length - 1 && newBastimentos[bastimentoIndex].name.trim()) {
        setFormData(prev => ({
          ...prev,
          bastimentos: [...newBastimentos, { name: '', additional_price: '' }],
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [key]: type === 'checkbox' ? checked : value
      }));
      setErrors(prev => ({ ...prev, [key]: '' }));
    }
  };

  const removeBastimento = (index) => {
    if (formData.bastimentos.length > 1) {
      const newBastimentos = formData.bastimentos.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, bastimentos: newBastimentos }));
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[`bastimento_name_${index}`];
        return newErrors;
      });
    }
  };

  const handleImage = e => {
    if (userType === 'employee') return;
    const file = e.target.files[0];
    if (file) setImageFile(file);
  };

  const filteredList = list.filter(food =>
    food.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const displayList = editingId ? filteredList.filter(food => food._id === editingId) : filteredList;

  const daysOfWeek = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  return (
    <div className="list-container">
      <h1 translate="yes">Menú Items</h1>

      <div className="search-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Buscar platillos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          translate="yes"
        />
      </div>

      <div className="food-grid">
        {displayList.length > 0 ? (
          displayList.map(food => (
            <div key={food._id} className="food-card">
              {editingId === food._id ? (
                <div className="edit-form">
                  <div className="form-header">
                    <h3 translate="yes">Editar: {food.name}</h3>
                  </div>
                  <div className="form-body">
                    <div className="form-group">
                      <label translate="yes">Imagen</label>
                      {food.image ? (
                        <img src={food.image} alt={food.name} className="edit-image-preview" />
                      ) : (
                        <p translate="yes">No hay imagen disponible</p>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImage}
                        disabled={userType === 'employee'}
                      />
                    </div>
                    <div className="form-group">
                      <label translate="yes">Nombre</label>
                      <input
                        value={formData.name}
                        onChange={(e) => handleChange(e, 'name')}
                        disabled={userType === 'employee'}
                        className={`form-input ${errors.name ? 'input-error' : ''}`}
                      />
                      {errors.name && <span className="error-message" translate="yes">{errors.name}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Categoría</label>
                      <select
                        value={formData.category}
                        onChange={(e) => handleChange(e, 'category')}
                        disabled={userType === 'employee'}
                        className={`form-select ${errors.category ? 'input-error' : ''}`}
                      >
                        <option value="Desayuno" translate="yes">Desayuno</option>
                        <option value="Almuerzo" translate="yes">Almuerzo</option>
                        <option value="Bebida" translate="yes">Bebida</option>
                        <option value="Ensalada" translate="yes">Ensalada</option>
                        <option value="Reposteria" translate="yes">Reposteria</option>
                        <option value="Combo" translate="yes">Combo</option>
                        <option value="Otros" translate="yes">Otros</option>
                        <option value= "Miscelania" translate='yes'>Miscelania</option>
                      </select>
                      {errors.category && <span className="error-message" translate="yes">{errors.category}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Precio</label>
                      <div className="price-input-container" translate="no">
                        <span className="currency-symbol" translate="no">C$</span>
                        <input
                          type="number"
                          value={formData.price}
                          onChange={(e) => handleChange(e, 'price')}
                          step="0.01"
                          disabled={userType === 'employee'}
                          className={`form-input ${errors.price ? 'input-error' : ''}`}
                        />
                      </div>
                      {errors.price && <span className="error-message" translate="yes">{errors.price}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Descripción</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleChange(e, 'description')}
                        className={`form-textarea ${errors.description ? 'input-error' : ''}`}
                      />
                      {errors.description && <span className="error-message" translate="yes">{errors.description}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Ingredientes</label>
                      <textarea
                        value={formData.ingredients}
                        onChange={(e) => handleChange(e, 'ingredients')}
                        className={`form-textarea ${errors.ingredients ? 'input-error' : ''}`}
                      />
                      {errors.ingredients && <span className="error-message" translate="yes">{errors.ingredients}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Tiempo de preparación</label>
                      <input
                        type="number"
                        value={formData.preparation_time}
                        onChange={(e) => handleChange(e, 'preparation_time')}
                        className={`form-input ${errors.preparation_time ? 'input-error' : ''}`}
                      />
                      {errors.preparation_time && <span className="error-message" translate="yes">{errors.preparation_time}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Cantidad diaria</label>
                      <input
                        type="number"
                        value={formData.daily_quantity}
                        onChange={(e) => handleChange(e, 'daily_quantity')}
                        className={`form-input ${errors.daily_quantity ? 'input-error' : ''}`}
                      />
                      {errors.daily_quantity && <span className="error-message" translate="yes">{errors.daily_quantity}</span>}
                    </div>
                    <div className="form-group">
                      <label translate="yes">Bastimentos (opcional)</label>
                      {formData.bastimentos.map((bastimento, index) => (
                        <div key={index} className="bastimento-group">
                          <div className="form-row">
                            <div className="form-group">
                              <input
                                value={bastimento.name}
                                onChange={(e) => handleChange(e, `bastimento_name_${index}`, index)}
                                type="text"
                                name={`bastimento_name_${index}`}
                                placeholder="e.g. Salsa adicional"
                                className={`form-input ${errors[`bastimento_name_${index}`] ? 'input-error' : ''}`}
                                translate="yes"
                              />
                              {errors[`bastimento_name_${index}`] && (
                                <span className="error-message" translate="yes">{errors[`bastimento_name_${index}`]}</span>
                              )}
                            </div>
                            {/*<div className="form-group">
                              <div className="price-input-container" translate="no">
                                <span className="currency-symbol" translate="no">C$</span>
                                <input
                                  value={bastimento.additional_price}
                                  type="number"
                                  step="0.01"
                                  className="form-input"
                                  disabled
                                />
                              </div>
                            </div>*/}
                          </div>
                          {formData.bastimentos.length > 1 && (
                            <button
                              type="button"
                              className="remove-bastimento-btn"
                              onClick={() => removeBastimento(index)}
                              translate="yes"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="form-group toggle-group">
                      <label className="toggle-label">
                        <div className="toggle-container">
                          <input
                            type="checkbox"
                            checked={formData.is_available}
                            onChange={(e) => handleChange(e, 'is_available')}
                            className="toggle-input"
                          />
                          <span className="toggle-slider"></span>
                        </div>
                        <span className="toggle-text" translate="yes">Disponible</span>
                      </label>
                    </div>
                    <div className="form-group toggle-group">
                      <label className="toggle-label">
                        <div className="toggle-container">
                          <input
                            type="checkbox"
                            checked={formData.is_menu_of_the_day}
                            onChange={(e) => handleChange(e, 'is_menu_of_the_day')}
                            className="toggle-input"
                          />
                          <span className={`toggle-slider ${formData.is_menu_of_the_day ? 'special' : ''}`}></span>
                        </div>
                        <span className="toggle-text" translate="yes">Menú del día</span>
                      </label>
                      {formData.is_menu_of_the_day && (
                        <div className="menu-of-day-badge">
                          <i className="fas fa-star"></i> <span translate="yes">Destacado</span>
                        </div>
                      )}
                    </div>
                    {formData.is_menu_of_the_day && (
                      <div className="form-group">
                        <label translate="yes">Días disponibles</label>
                        <div className={`days-selection ${isMobile ? 'mobile-view' : ''}`}>
                          {daysOfWeek.map(day => (
                            <label
                              key={day}
                              className={`day-option ${formData.available_days.includes(day) ? 'selected' : ''}`}
                              title={day}
                            >
                              <input
                                type="checkbox"
                                name="available_days"
                                value={day}
                                checked={formData.available_days.includes(day)}
                                onChange={(e) => handleChange(e, 'available_days')}
                                className="day-checkbox"
                              />
                              <span translate="yes">{isMobile ? day.charAt(0).toUpperCase() : day}</span>
                            </label>
                          ))}
                        </div>
                        {errors.available_days && <span className="error-message" translate="yes">{errors.available_days}</span>}
                      </div>
                    )}
                    <div className="form-actions">
                      <button onClick={saveEdit} className="save-btn" translate="yes">Actualizar</button>
                      <button onClick={cancelEdit} className="cancel-btn" translate="yes">Cancelar</button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="card-header">
                    <h3>{food.name}</h3>
                    <span className="price" translate="no">
                      <span className="currency-symbol" translate="no">C$</span>
                      {food.price.toFixed(2)}
                    </span>
                  </div>
                  <div className="card-body">
                    {food.image ? (
                      <img src={food.image} alt={food.name} className="food-image" />
                    ) : (
                      <p translate="yes">No hay imagen disponible</p>
                    )}
                    <div className="card-details">
                      <p><span translate="yes">Categoría:</span> <span translate="yes">{food.category}</span></p>
                      <p><span translate="yes">Descripción:</span> {food.description || <span translate="yes">N/A</span>}</p>
                      <p><span translate="yes">Ingredientes:</span> {food.ingredients.length > 0 ? food.ingredients.join(", ") : <span translate="yes">N/A</span>}</p>
                      <p><span translate="yes">Disponible:</span> <span translate="yes">{food.is_available ? 'Sí' : 'No'}</span></p>
                      <p><span translate="yes">Menú del día:</span> <span translate="yes">{food.is_menu_of_the_day ? 'Sí' : 'No'}</span></p>
                      <p><span translate="yes">Días disponibles:</span> <span translate="yes">{food.available_days.length > 0 ? food.available_days.join(", ") : 'N/A'}</span></p>
                      <p><span translate="yes">Bastimentos:</span> {food.bastimentos.length > 0 ? food.bastimentos.map(b => `${b.name} (C$${b.additional_price.toFixed(2)})`).join(", ") : <span translate="yes">N/A</span>}</p>
                    </div>
                    <div className="form-actions">
                      <button onClick={() => startEdit(food)} className="edit-btn" translate="yes">Editar</button>
                      {userType !== 'employee' && (
                        <button onClick={() => removeFood(food._id)} className="delete-btn" translate="yes">Eliminar</button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          ))
        ) : (
          <div className="empty-state" translate="yes">No se encontraron platillos</div>
        )}
      </div>
    </div>
  );
};

export default List;