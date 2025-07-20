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
  const userType = localStorage.getItem("userType");

  useEffect(() => {
    fetchList();
  }, []);

  const fetchList = async () => {
    let cafeteriaId;

    if (userType === "employee") {
      cafeteriaId = localStorage.getItem("cafeteria_id");
      if (!cafeteriaId) {
        return toast.error("Cafeteria ID not found in local storage");
      }
    } else {
      const userId = localStorage.getItem("user_id");
      if (!userId) {
        return toast.error("User ID not found");
      }
      try {
        const caf = await axios.get(`${url}/api/cafetin/by-owner/${userId}`);
        if (!caf.data.success) {
          return toast.error("Cafeteria not found");
        }
        cafeteriaId = caf.data.data._id;
        localStorage.setItem("cafeteria_id", cafeteriaId);
      } catch (e) {
        return toast.error("Error fetching cafeteria");
      }
    }

    try {
      const foods = await axios.get(`${url}/api/food/list/by-cafeteria/${cafeteriaId}`);
      if (foods.data.success) {
        setList(foods.data.data);
      } else {
        toast.error("Error loading foods");
      }
    } catch (e) {
      toast.error("Error loading foods");
    }
  };

  const startEdit = (food) => {
    setEditingId(food._id);
    setFormData({
      ...food,
      ingredients: food.ingredients.join(", "),
      is_available: food.is_available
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
      ["name", "category", "price", "description", "is_available", "preparation_time", "daily_quantity"].forEach(key => fd.append(key, formData[key]));
      fd.append("ingredients", JSON.stringify(formData.ingredients.split(",").map(s => s.trim())));
      if (imageFile) fd.append("image", imageFile);

      const res = await axios.put(`${url}/api/food/update`, fd, {
        headers: { "Content-Type": "multipart/form-data" }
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
    if (userType === 'employee') return; // Prevent image selection for employees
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
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImage}
                      disabled={userType === 'employee'}
                    />
                  </div>
                  <div className="form-group">
                    <label>Nombre</label>
                    <input
                      value={formData.name}
                      onChange={(e) => handleChange(e, 'name')}
                      disabled={userType === 'employee'}
                    />
                  </div>
                  <div className="form-group">
                    <label>Categoria</label>
                    <select
                      value={formData.category}
                      onChange={(e) => handleChange(e, 'category')}
                      disabled={userType === 'employee'}
                    >
                      <option value="Almuerzo">Almuerzo</option>
                      <option value="Bebida">Bebida</option>
                      <option value="Ensalada">Ensalada</option>
                      <option value="Reposteria">Reposteria</option>
                      <option value="Combo">Combo</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Precio</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => handleChange(e, 'price')}
                      step="0.01"
                      disabled={userType === 'employee'}
                    />
                  </div>
                  <div className="form-group">
                    <label>Descripción</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => handleChange(e, 'description')}
                    />
                  </div>
                  <div className="form-group">
                    <label>Ingredientes</label>
                    <textarea
                      value={formData.ingredients}
                      onChange={(e) => handleChange(e, 'ingredients')}
                    />
                  </div>
                  <div className="form-group">
                    <label>Tiempo de preparación</label>
                    <input
                      type="number"
                      value={formData.preparation_time}
                      onChange={(e) => handleChange(e, 'preparation_time')}
                    />
                  </div>
                  <div className="form-group">
                    <label>Cantidad diaria</label>
                    <input
                      type="number"
                      value={formData.daily_quantity}
                      onChange={(e) => handleChange(e, 'daily_quantity')}
                    />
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
                    <button onClick={saveEdit} className="save-btn">Actualizar</button>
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
                  </div>
                  <div className="form-actions">
                    <button onClick={() => startEdit(food)} className="edit-btn">Editar</button>
                    {userType !== 'employee' && (
                      <button onClick={() => removeFood(food._id)} className="delete-btn">Eliminar</button>
                    )}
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