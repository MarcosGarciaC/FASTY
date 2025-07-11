import React, { useEffect, useState } from 'react';
import './List.css';
import axios from "axios";
import { toast } from "react-toastify";
import Select from 'react-select';

const List = ({ url }) => {
  const [list, setList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    const userId = localStorage.getItem("user_id");
    if (!userId) return toast.error("User ID not found");
    try {
      const caf = await axios.get(`${url}/api/cafetin/by-owner/${userId}`);
      if (!caf.data.success) return toast.error("Cafeteria not found");
      localStorage.setItem("cafeteria_id", caf.data.data._id);
      const foods = await axios.get(`${url}/api/food/list/by-cafeteria/${caf.data.data._id}`);
      if (foods.data.success) {
        setList(foods.data.data);
      }
    } catch (e) {
      toast.error("Error loading foods");
    }
  };

  const getLabel = (value) => {
    switch (value) {
      case 'student': return 'Estudiantes';
      case 'professor': return 'Profesores';
      case 'admin_worker': return 'Trabajadores Administrativos';
      default: return value;
    }
  };

  const startEdit = (food) => {
    setEditingId(food._id);
    setFormData({
      ...food,
      ingredients: food.ingredients.join(", "),
      is_available: food.is_available,
      is_discount_available: food.is_discount_available || false,
      discount_percentage: food.discount_percentage || 0,
      public_goal: food.public_goal || []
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
      // Validate discount conditions
      const isDiscountValid =
        formData.is_discount_available &&
        formData.discount_percentage > 0 &&
        formData.public_goal?.length > 0;

      // Prepare FormData
      const fd = new FormData();
      fd.append("id", formData._id);
      ["name", "category", "price", "description", "preparation_time", "daily_quantity"].forEach(
        (key) => fd.append(key, formData[key])
      );
      fd.append("ingredients", JSON.stringify(formData.ingredients.split(",").map((s) => s.trim())));
      
      // Set discount-related fields based on validation
      fd.append("is_discount_available", isDiscountValid ? formData.is_discount_available : false);
      fd.append("discount_percentage", isDiscountValid ? formData.discount_percentage : 0);
      fd.append("public_goal", JSON.stringify(isDiscountValid ? formData.public_goal : []));
      fd.append("is_available", formData.is_available);

      if (imageFile) fd.append("image", imageFile);

      const res = await axios.put(`${url}/api/food/update`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        toast.success(res.data.message);
        cancelEdit();
        fetchList();
      } else {
        toast.error("Error updating food");
      }
    } catch (e) {
      toast.error("Error updating food");
    }
  };

  const removeFood = async (id) => {
    const confirmed = window.confirm("¿Estás seguro que deseas eliminar este producto?");
    if (!confirmed) return;

    try {
      const res = await axios.post(`${url}/api/food/remove`, { id });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchList();
      } else {
        toast.error("Error deleting food");
      }
    } catch (e) {
      toast.error("Error deleting food");
    }
  };

  const handleChange = (e, key) => {
    const { value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [key]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImage = e => {
    const file = e.target.files[0];
    if (file) setImageFile(file);
  };

  const filteredList = list.filter(food =>
    food.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="list-container">
      <h1>Menú Items</h1>

      <div className="search-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Buscar platillos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="food-grid">
        {filteredList.map(food => (
          <div key={food._id} className="food-card">
            {editingId === food._id ? (
              <div className="edit-form">
                <div className="form-header">
                  <h3>Editar: {food.name}</h3>
                </div>
                <div className="form-body">
                  <div className="form-group">
                    <label>Imagen</label>
                    {food.image ? (
                      <img src={food.image} alt={food.name} className="edit-image-preview" />
                    ) : (
                      <p>No image available</p>
                    )}
                    <input type="file" accept="image/*" onChange={handleImage} />
                  </div>
                  <div className="form-group">
                    <label>Nombre</label>
                    <input value={formData.name} onChange={(e) => handleChange(e, 'name')} />
                  </div>
                  <div className="form-group">
                    <label>Categoria</label>
                    <select value={formData.category} onChange={(e) => handleChange(e, 'category')}>
                      <option value="Almuerzo">Almuerzo</option>
                      <option value="Bebida">Bebida</option>
                      <option value="Ensalada">Ensalada</option>
                      <option value="Reposteria">Reposteria</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Precio</label>
                    <div className="price-discount-group">
                      <input
                        type="number"
                        value={formData.price}
                        onChange={(e) => handleChange(e, 'price')}
                        step="0.01"
                      />
                      <div className="checkbox-group">
                        <label>
                          <input
                            type="checkbox"
                            checked={formData.is_discount_available}
                            onChange={(e) => handleChange(e, 'is_discount_available')}
                          />
                          ¿Descuento disponible?
                        </label>
                      </div>
                      Datos de descuento a aplicar
                      {formData.is_discount_available && (
                        <div className="discount-inputs">
                          <input
                            type="number"
                            value={formData.discount_percentage}
                            onChange={(e) => handleChange(e, 'discount_percentage')}
                            placeholder="Porcentaje de descuento"
                            min="0"
                            max="100"
                            step="1"
                          />
                          <div className="public-goal-group">
                            <Select
                              isMulti
                              placeholder="Público de descuento"
                              value={(formData.public_goal || []).map(value => ({ value, label: getLabel(value) }))}
                              onChange={(selectedOptions) =>
                                setFormData(prev => ({
                                  ...prev,
                                  public_goal: selectedOptions.map(option => option.value)
                                }))
                              }
                              options={[
                                { value: 'student', label: 'Estudiantes' },
                                { value: 'professor', label: 'Profesores' },
                                { value: 'admin_worker', label: 'Trabajadores Administrativos' },
                              ]}
                              className="react-select-container"
                              classNamePrefix="react-select"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Descripción</label>
                    <textarea value={formData.description} onChange={(e) => handleChange(e, 'description')} />
                  </div>
                  <div className="form-group">
                    <label>Ingredientes</label>
                    <textarea value={formData.ingredients} onChange={(e) => handleChange(e, 'ingredients')} />
                  </div>
                  <div className="form-group">
                    <label>Tiempo de preparación</label>
                    <input type="number" value={formData.preparation_time} onChange={(e) => handleChange(e, 'preparation_time')} />
                  </div>
                  <div className="form-group">
                    <label>Cantidad diaria</label>
                    <input type="number" value={formData.daily_quantity} onChange={(e) => handleChange(e, 'daily_quantity')} />
                  </div>
                  <div className="form-group checkbox-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={formData.is_available}
                        onChange={(e) => handleChange(e, 'is_available')}
                      />
                      Disponible
                    </label>
                  </div>
                  <div className="form-actions">
                    <button onClick={saveEdit} className="save-btn">Actualizar</button  >
                    <button onClick={cancelEdit} className="cancel-btn">Cancelar</button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="card-header">
                  <h3>{food.name}</h3>
                  <span className="price">C${food.price.toFixed(2)}</span>
                </div>
                <div className="card-body">
                  {food.image ? (
                    <img src={food.image} alt={food.name} className="food-image" />
                  ) : (
                    <p>No image available</p>
                  )}
                  <div className="card-details">
                    <p><span>Categoria:</span> {food.category}</p>
                    <p><span>Descripción:</span> {food.description || 'N/A'}</p>
                    <p><span>Ingredientes:</span> {food.ingredients.length > 0 ? food.ingredients.join(", ") : 'N/A'}</p>
                    <p><span>Disponible:</span> {food.is_available ? 'Sí' : 'No'}</p>
                    <p><span>Descuento:</span> {food.is_discount_available ? `${food.discount_percentage}%` : 'No'}</p>
                    <p><span>Dirigido a:</span> {food.public_goal?.length > 0 ? food.public_goal.map(getLabel).join(", ") : 'N/A'}</p>
                  </div>
                  <div className="form-actions">
                    <button onClick={() => startEdit(food)} className="edit-btn">Editar</button>
                    <button onClick={() => removeFood(food._id)} className="delete-btn">Eliminar</button>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default List;