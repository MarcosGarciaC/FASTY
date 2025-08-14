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
      available_days: Array.isArray(food.available_days) ? food.available_days : []
    });
    setImageFile(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData({});
    setImageFile(null);
  };

  const saveEdit = async () => {
    try {
      const fd = new FormData();
      fd.append("id", formData._id);
      ["name", "category", "price", "description", "is_available", "preparation_time", "daily_quantity", "is_menu_of_the_day"].forEach(key => fd.append(key, formData[key]));
      fd.append("ingredients", JSON.stringify(formData.ingredients.split(",").map(s => s.trim())));
      fd.append("available_days", formData.available_days.join(","));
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

  const handleChange = (e, key) => {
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
    } else {
      setFormData(prev => ({
        ...prev,
        [key]: type === 'checkbox' ? checked : value
      }));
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
                      />
                    </div>
                    <div className="form-group">
                      <label translate="yes">Categoría</label>
                      <select
                        value={formData.category}
                        onChange={(e) => handleChange(e, 'category')}
                        disabled={userType === 'employee'}
                      >
                        <option value="Desayuno" translate='yes'>Desayuno</option>
                        <option value="Almuerzo" translate="yes">Almuerzo</option>
                        <option value="Bebida" translate="yes">Bebida</option>
                        <option value="Ensalada" translate="yes">Ensalada</option>
                        <option value="Reposteria" translate="yes">Reposteria</option>
                        <option value="Combo" translate="yes">Combo</option>
                        <option value="Otros" translate="yes">Otros</option>

                      </select>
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
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label translate="yes">Descripción</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleChange(e, 'description')}
                      />
                    </div>
                    <div className="form-group">
                      <label translate="yes">Ingredientes</label>
                      <textarea
                        value={formData.ingredients}
                        onChange={(e) => handleChange(e, 'ingredients')}
                      />
                    </div>
                    <div className="form-group">
                      <label translate="yes">Tiempo de preparación</label>
                      <input
                        type="number"
                        value={formData.preparation_time}
                        onChange={(e) => handleChange(e, 'preparation_time')}
                      />
                    </div>
                    <div className="form-group">
                      <label translate="yes">Cantidad diaria</label>
                      <input
                        type="number"
                        value={formData.daily_quantity}
                        onChange={(e) => handleChange(e, 'daily_quantity')}
                      />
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