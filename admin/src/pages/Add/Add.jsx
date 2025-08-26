import React, { useState, useEffect, useCallback } from 'react';
import './Add.css';
import axios from 'axios';
import { toast } from 'react-toastify';
import Cropper from 'react-easy-crop';

const Add = ({ url }) => {
  const [image, setImage] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [data, setData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Almuerzo',
    ingredients: '',
    is_available: true,
    preparation_time: '',
    daily_quantity: '',
    cafeteria_id: '',
    is_menu_of_the_day: false,
    available_days: [],
    bastimentos: [{ name: '', additional_price: '' }],
    fresco_incluido: [{ name: '' }],
    extras: [{ name: '', additional_price: '', is_available: true }],
  });
  const [errors, setErrors] = useState({});
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const fetchCafeteriaId = async () => {
      const userId = localStorage.getItem('user_id');
      if (!userId) {
        toast.error('User ID not found', { toastId: 'user_id_error' });
        return;
      }
      try {
        const response = await axios.get(`${url}/api/cafetin/by-owner/${userId}`);
        if (response.data.success) {
          setData((prev) => ({
            ...prev,
            cafeteria_id: response.data.data._id,
          }));
        } else {
          toast.error('No cafeteria found for this user', { toastId: 'no_cafeteria_error' });
        }
      } catch (error) {
        console.error('Error fetching cafeteria:', error);
        toast.error('Error getting cafeteria ID', { toastId: 'fetch_cafeteria_error' });
      }
    };
    fetchCafeteriaId();
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [url]);

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const createCroppedImage = useCallback(async () => {
    try {
      const img = new Image();
      img.src = URL.createObjectURL(image);
      await new Promise((resolve) => (img.onload = resolve));
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const { width, height, x, y } = croppedAreaPixels;
      const size = Math.min(width, height);
      canvas.width = size;
      canvas.height = size;
      ctx.drawImage(img, x, y, width, height, 0, 0, size, size);
      const croppedImageBlob = await new Promise((resolve) =>
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.8)
      );
      const croppedFile = new File([croppedImageBlob], image.name, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      setCroppedImage(croppedFile);
      setShowCropper(false);
    } catch (error) {
      console.error('Error cropping image:', error);
      toast.error('Error cropping image', { toastId: 'crop_error' });
    }
  }, [image, croppedAreaPixels]);

  const validateForm = () => {
    const newErrors = {};
    if (!croppedImage) {
      newErrors.image = 'Cropped image is required';
    } else if (!['image/jpeg', 'image/png', 'image/jpg'].includes(croppedImage.type)) {
      newErrors.image = 'Only JPEG, JPG, or PNG images are allowed';
    } else if (croppedImage.size > 5 * 1024 * 1024) {
      newErrors.image = 'Image size must be less than 5MB';
    }
    if (!data.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (data.name.length < 3 || data.name.length > 100) {
      newErrors.name = 'Name must be between 3 and 100 characters';
    }
    if (data.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }
    const price = Number(data.price);
    if (!data.price) {
      newErrors.price = 'Price is required';
    } else if (isNaN(price) || price <= 0) {
      newErrors.price = 'Price must be a positive number';
    }
    const validCategories = ['Desayuno', 'Almuerzo', 'Bebida', 'Ensalada', 'Reposteria', 'Combo', 'Otros', 'Miscelania'];
    if (!validCategories.includes(data.category)) {
      newErrors.category = 'Invalid category selected';
    }
    if (data.ingredients.length > 300) {
      newErrors.ingredients = 'Ingredients must be less than 300 characters';
    }
    const prepTime = Number(data.preparation_time);
    if (!data.preparation_time) {
      newErrors.preparation_time = 'Preparation time is required';
    } else if (isNaN(prepTime) || prepTime <= 0 || prepTime > 120) {
      newErrors.preparation_time = 'Preparation time must be between 1 and 120 minutes';
    }
    const quantity = Number(data.daily_quantity);
    if (!data.daily_quantity) {
      newErrors.daily_quantity = 'Daily quantity is required';
    } else if (isNaN(quantity) || quantity <= 0 || quantity > 1000) {
      newErrors.daily_quantity = 'Daily quantity must be between 1 and 1000';
    }
    if (!data.cafeteria_id) {
      newErrors.cafeteria_id = 'Cafeteria ID is required';
    }
    if (data.is_menu_of_the_day && data.available_days.length === 0) {
      newErrors.available_days = 'Select at least one day for menu of the day';
    }
    data.bastimentos.forEach((bastimento, index) => {
      if (bastimento.name.trim()) {
        if (bastimento.name.length < 2 || bastimento.name.length > 50) {
          newErrors[`bastimento_name_${index}`] = 'Bastimento name must be between 2 and 50 characters';
        }
        const additionalPrice = Number(bastimento.additional_price);
        if (bastimento.additional_price && (isNaN(additionalPrice) || additionalPrice < 0)) {
          newErrors[`bastimento_price_${index}`] = 'Additional price must be a positive number';
        }
      }
    });
    data.fresco_incluido.forEach((fresco, index) => {
      if (fresco.name.trim()) {
        if (fresco.name.length < 2 || fresco.name.length > 50) {
          newErrors[`fresco_incluido_name_${index}`] = 'Fresco incluido name must be between 2 and 50 characters';
        }
      }
    });
    data.extras.forEach((extra, index) => {
      if (extra.name.trim()) {
        if (extra.name.length < 2 || extra.name.length > 50) {
          newErrors[`extra_name_${index}`] = 'Extra name must be between 2 and 50 characters';
        }
        const additionalPrice = Number(extra.additional_price);
        if (extra.additional_price && (isNaN(additionalPrice) || additionalPrice < 0)) {
          newErrors[`extra_price_${index}`] = 'Additional price must be a positive number';
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onChangeHandler = (event, index) => {
    const { name, value, type, checked } = event.target;
    if (name === 'available_days') {
      const days = data.available_days.includes(value)
        ? data.available_days.filter((day) => day !== value)
        : [...data.available_days, value];
      setData((prev) => ({ ...prev, available_days: days }));
      setErrors((prev) => ({ ...prev, available_days: '' }));
    } else if (name.startsWith('bastimento_')) {
      const [, field, idx] = name.split('_');
      const newBastimentos = [...data.bastimentos];
      newBastimentos[index] = {
        ...newBastimentos[index],
        [field === 'price' ? 'additional_price' : field]: value,
      };
      setData((prev) => ({ ...prev, bastimentos: newBastimentos }));
      setErrors((prev) => ({ ...prev, [`bastimento_${field}_${index}`]: '' }));
      if (index === data.bastimentos.length - 1 && newBastimentos[index].name.trim()) {
        setData((prev) => ({
          ...prev,
          bastimentos: [...newBastimentos, { name: '', additional_price: '' }],
        }));
      }
    } else if (name.startsWith('fresco_incluido_')) {
      const newFrescos = [...data.fresco_incluido];
      newFrescos[index] = {
        ...newFrescos[index],
        name: value,
      };
      setData((prev) => ({ ...prev, fresco_incluido: newFrescos }));
      setErrors((prev) => ({ ...prev, [`fresco_incluido_name_${index}`]: '' }));
      if (index === data.fresco_incluido.length - 1 && newFrescos[index].name.trim()) {
        setData((prev) => ({
          ...prev,
          fresco_incluido: [...newFrescos, { name: '' }],
        }));
      }
    } else if (name.startsWith('extra_')) {
      const [, field, idx] = name.split('_');
      const newExtras = [...data.extras];
      newExtras[index] = {
        ...newExtras[index],
        [field === 'price' ? 'additional_price' : (field === 'is_available' ? 'is_available' : field)]: field === 'is_available' ? checked : value,
      };
      setData((prev) => ({ ...prev, extras: newExtras }));
      setErrors((prev) => ({ ...prev, [`extra_${field}_${index}`]: '' }));
      if (index === data.extras.length - 1 && newExtras[index].name.trim()) {
        setData((prev) => ({
          ...prev,
          extras: [...newExtras, { name: '', additional_price: '', is_available: true }],
        }));
      }
    } else {
      setData((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const removeExtra = (index) => {
    if (data.extras.length > 1) {
      const newExtras = data.extras.filter((_, i) => i !== index);
      setData((prev) => ({ ...prev, extras: newExtras }));
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`extra_name_${index}`];
        delete newErrors[`extra_price_${index}`];
        return newErrors;
      });
    }
  };

  const removeBastimento = (index) => {
    if (data.bastimentos.length > 1) {
      const newBastimentos = data.bastimentos.filter((_, i) => i !== index);
      setData((prev) => ({ ...prev, bastimentos: newBastimentos }));
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`bastimento_name_${index}`];
        delete newErrors[`bastimento_price_${index}`];
        return newErrors;
      });
    }
  };

  const removeFrescoIncluido = (index) => {
    if (data.fresco_incluido.length > 1) {
      const newFrescos = data.fresco_incluido.filter((_, i) => i !== index);
      setData((prev) => ({ ...prev, fresco_incluido: newFrescos }));
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`fresco_incluido_name_${index}`];
        return newErrors;
      });
    }
  };

  const onImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setShowCropper(true);
      setErrors((prev) => ({ ...prev, image: '' }));
    }
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the errors in the form', { toastId: 'form_validation_error' });
      return;
    }
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('description', data.description);
    formData.append('price', Number(data.price));
    formData.append('category', data.category);
    formData.append('ingredients', data.ingredients);
    formData.append('is_available', data.is_available);
    formData.append('preparation_time', data.preparation_time);
    formData.append('daily_quantity', data.daily_quantity);
    formData.append('cafeteria_id', data.cafeteria_id);
    formData.append('is_menu_of_the_day', data.is_menu_of_the_day);
    formData.append('available_days', data.is_menu_of_the_day ? data.available_days.join(',') : '');
    const validBastimentos = data.bastimentos
      .filter((b) => b.name.trim())
      .map((b) => ({
        name: b.name,
        additional_price: Number(b.additional_price) || 0,
      }));
    formData.append('bastimentos', JSON.stringify(validBastimentos));
    const validFrescos = data.fresco_incluido
      .filter((f) => f.name.trim())
      .map((f) => ({
        name: f.name,
      }));
    formData.append('fresco_incluido', JSON.stringify(validFrescos));
    const validExtras = data.extras
      .filter((e) => e.name.trim())
      .map((e) => ({
        name: e.name,
      }));
    formData.append('extras', JSON.stringify(validExtras));
    if (croppedImage) {
      formData.append('image', croppedImage);
    }
    try {
      const response = await axios.post(`${url}/api/food/add`, formData);
      if (response.data.success) {
        setData({
          name: '',
          description: '',
          price: '',
          category: 'Almuerzo',
          ingredients: '',
          is_available: true,
          preparation_time: '',
          daily_quantity: '',
          cafeteria_id: data.cafeteria_id,
          is_menu_of_the_day: false,
          available_days: [],
          bastimentos: [{ name: '', additional_price: '' }],
          fresco_incluido: [{ name: '' }],
          extras: [{ name: '', additional_price: '', is_available: true }],
        });
        setImage(null);
        setCroppedImage(null);
        setShowCropper(false);
        setErrors({});
        toast.success(response.data.message, { toastId: 'add_food_success' });
      } else {
        toast.error(response.data.message || 'Error adding food', { toastId: 'add_food_error' });
      }
    } catch (error) {
      toast.error('Request failed', { toastId: 'request_failed_error' });
      console.error(error);
    }
  };

  return (
    <div className="add-form-container">
      <form className="food-form" onSubmit={onSubmitHandler}>
        <h2 translate="yes">Agrega una nueva comida</h2>
        <div className="form-group image-upload">
          <label className="form-label" translate="yes">Sube tu imagen</label>
          <div className="image-preview">
            <label htmlFor="image" className="image-upload-label">
              {croppedImage ? (
                <img src={URL.createObjectURL(croppedImage)} alt="preview" className="preview-image" />
              ) : (
                <div className="upload-placeholder">
                  <i className="fa-solid fa-cloud-arrow-up upload-icon"></i>
                  <span className="upload-text" translate="yes">Click para subir</span>
                </div>
              )}
            </label>
            <input
              onChange={onImageChange}
              type="file"
              id="image"
              accept="image/jpeg,image/png,image/jpg"
              hidden
            />
          </div>
          {errors.image && <span className="error-message" translate="yes">{errors.image}</span>}
          {showCropper && image && (
            <div className="cropper-container">
              <div className="cropper-wrapper">
                <Cropper
                  image={URL.createObjectURL(image)}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                  cropShape="rect"
                  showGrid={false}
                />
              </div>
              <div className="cropper-controls">
                <button type="button" onClick={createCroppedImage} translate="yes">
                  Recortar Imagen
                </button>
                <button type="button" onClick={() => setShowCropper(false)} translate="yes">
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="form-group">
          <label className="form-label" translate="yes">Nombre del producto</label>
          <input
            onChange={onChangeHandler}
            value={data.name}
            type="text"
            name="name"
            placeholder="e.g. Pollo frito"
            className={`form-input ${errors.name ? 'input-error' : ''}`}
            translate="yes"
          />
          {errors.name && <span className="error-message" translate="yes">{errors.name}</span>}
        </div>
        <div className="form-group">
          <label className="form-label" translate="yes">Descripción (opcional)</label>
          <textarea
            onChange={onChangeHandler}
            value={data.description}
            name="description"
            rows="3"
            placeholder="Describe el platillo..."
            className={`form-textarea ${errors.description ? 'input-error' : ''}`}
            translate="yes"
          />
          {errors.description && <span className="error-message" translate="yes">{errors.description}</span>}
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label" translate="yes">Categoría</label>
            <select
              onChange={onChangeHandler}
              value={data.category}
              name="category"
              className={`form-select ${errors.category ? 'input-error' : ''}`}
            >
              <option value="Desayuno" translate="yes">Desayuno</option>
              <option value="Almuerzo" translate="yes">Almuerzo</option>
              <option value="Bebida" translate="yes">Bebida</option>
              <option value="Ensalada" translate="yes">Ensalada</option>
              <option value="Reposteria" translate="yes">Repostería</option>
              <option value="Combo" translate="yes">Combo</option>
              <option value="Otros" translate="yes">Otros</option>
              <option value="Miscelania" translate="yes">Miscelanía</option>
            </select>
            {errors.category && <span className="error-message" translate="yes">{errors.category}</span>}
          </div>
          <div className="form-group">
            <label className="form-label" translate="yes">Precio <span className="currency-symbol" translate="no">C$</span></label>
            <div className="price-input-container" translate="no">
              <input
                onChange={onChangeHandler}
                value={data.price}
                type="number"
                name="price"
                placeholder="e.g. 50"
                step="0.01"
                className={`form-input ${errors.price ? 'input-error' : ''}`}
              />
            </div>
            {errors.price && <span className="error-message" translate="yes">{errors.price}</span>}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label" translate="yes">Ingredientes (opcional)</label>
          <textarea
            onChange={onChangeHandler}
            value={data.ingredients}
            name="ingredients"
            rows="2"
            placeholder="e.g. arroz, pollo, ensalada"
            className={`form-textarea ${errors.ingredients ? 'input-error' : ''}`}
            translate="yes"
          />
          {errors.ingredients && <span className="error-message" translate="yes">{errors.ingredients}</span>}
        </div>
        <div className="form-group">
          <label className="form-label" translate="yes">Bastimentos (opcional)</label>
          {data.bastimentos.map((bastimento, index) => (
            <div key={index} className="bastimento-group">
              <div className="form-row">
                <div className="form-group" style={{ flex: '2 1 40%' }}>
                  <label className="form-label" translate="yes">Nombre</label>
                  <input
                    onChange={(e) => onChangeHandler(e, index)}
                    value={bastimento.name}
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
                <div className="form-group" style={{ flex: '1 1 30%' }}>
                  <div className="price-input-container" translate="no">
                    <label className="form-label" translate="yes">Precio Adicional <span className="currency-symbol" translate="no">C$</span></label>
                    <input
                      onChange={(e) => onChangeHandler(e, index)}
                      value={bastimento.additional_price || ''}
                      type="number"
                      name={`bastimento_price_${index}`}
                      placeholder="e.g. 5"
                      step="0.01"
                      className={`form-input ${errors[`bastimento_price_${index}`] ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors[`bastimento_price_${index}`] && (
                    <span className="error-message" translate="yes">{errors[`bastimento_price_${index}`]}</span>
                  )}
                </div>
              </div>
              {data.bastimentos.length > 1 && (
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
        <div className="form-group">
          <label className="form-label" translate="yes">Fresco Incluido (opcional)</label>
          {data.fresco_incluido.map((fresco, index) => (
            <div key={index} className="fresco_incluido-group">
              <div className="form-row">
                <div className="form-group" style={{ flex: '2 1 40%' }}>
                  <label className="form-label" translate="yes">Nombre</label>
                  <input
                    onChange={(e) => onChangeHandler(e, index)}
                    value={fresco.name}
                    type="text"
                    name={`fresco_incluido_name_${index}`}
                    placeholder="e.g. Jugo de naranja"
                    className={`form-input ${errors[`fresco_incluido_name_${index}`] ? 'input-error' : ''}`}
                    translate="yes"
                  />
                  {errors[`fresco_incluido_name_${index}`] && (
                    <span className="error-message" translate="yes">{errors[`fresco_incluido_name_${index}`]}</span>
                  )}
                </div>
              </div>
              {data.fresco_incluido.length > 1 && (
                <button
                  type="button"
                  className="remove-fresco_incluido-btn"
                  onClick={() => removeFrescoIncluido(index)}
                  translate="yes"
                >
                  <i className="fas fa-trash"></i>
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="form-group">
          <label className="form-label" translate="yes">Extras (opcional)</label>
          {data.extras.map((extra, index) => (
            <div key={index} className="extra-group">
              <div className="form-row">
                <div className="form-group" style={{ flex: '2 1 40%' }}>
                  <label className="form-label" translate="yes">Nombre</label>
                  <input
                    onChange={(e) => onChangeHandler(e, index)}
                    value={extra.name}
                    type="text"
                    name={`extra_name_${index}`}
                    placeholder="e.g. Queso adicional"
                    className={`form-input ${errors[`extra_name_${index}`] ? 'input-error' : ''}`}
                    translate="yes"
                  />
                  {errors[`extra_name_${index}`] && (
                    <span className="error-message" translate="yes">{errors[`extra_name_${index}`]}</span>
                  )}
                </div>
                <div className="form-group" style={{ flex: '1 1 30%' }}>
                  <div className="price-input-container" translate="no">
                    <label className="form-label" translate="yes">Precio Adicional <span className="currency-symbol" translate="no">C$</span></label>
                    <input
                      onChange={(e) => onChangeHandler(e, index)}
                      value={extra.additional_price || ''}
                      type="number"
                      name={`extra_price_${index}`}
                      placeholder="e.g. 5"
                      step="0.01"
                      className={`form-input ${errors[`extra_price_${index}`] ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors[`extra_price_${index}`] && (
                    <span className="error-message" translate="yes">{errors[`extra_price_${index}`]}</span>
                  )}
                </div>
                <div className="form-group" style={{ flex: '1 1 20%', display: 'flex', alignItems: 'center' }}>
                  <label className="toggle-label">
                    <div className="toggle-container">
                      <input
                        type="checkbox"
                        name={`extra_is_available_${index}`}
                        checked={extra.is_available}
                        onChange={(e) => onChangeHandler(e, index)}
                        className="toggle-input"
                      />
                      <span className="toggle-slider"></span>
                    </div>
                    <span className="toggle-text" translate="yes">Disponible</span>
                  </label>
                </div>
              </div>
              {data.extras.length > 1 && (
                <button
                  type="button"
                  className="remove-extra-btn"
                  onClick={() => removeExtra(index)}
                  translate="yes"
                >
                  <i className="fas fa-trash"></i>
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label" translate="yes">Tiempo de preparación (min)</label>
            <input
              onChange={onChangeHandler}
              value={data.preparation_time}
              type="number"
              name="preparation_time"
              placeholder="e.g. 15"
              className={`form-input ${errors.preparation_time ? 'input-error' : ''}`}
              translate="yes"
            />
            {errors.preparation_time && <span className="error-message" translate="yes">{errors.preparation_time}</span>}
          </div>
          <div className="form-group">
            <label className="form-label" translate="yes">Cantidad Diaria</label>
            <input
              onChange={onChangeHandler}
              value={data.daily_quantity}
              type="number"
              name="daily_quantity"
              placeholder="e.g. 30"
              className={`form-input ${errors.daily_quantity ? 'input-error' : ''}`}
              translate="yes"
            />
            {errors.daily_quantity && <span className="error-message" translate="yes">{errors.daily_quantity}</span>}
          </div>
        </div>
        <div className="form-group toggle-group">
          <label className="toggle-label">
            <div className="toggle-container">
              <input
                type="checkbox"
                name="is_available"
                checked={data.is_available}
                onChange={onChangeHandler}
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
                name="is_menu_of_the_day"
                checked={data.is_menu_of_the_day}
                onChange={onChangeHandler}
                className="toggle-input"
              />
              <span className={`toggle-slider ${data.is_menu_of_the_day ? 'special' : ''}`}></span>
            </div>
            <span className="toggle-text" translate="yes">Menú del día</span>
          </label>
          {data.is_menu_of_the_day && (
            <div className="menu-of-day-badge">
              <i className="fas fa-star"></i>
              <span translate="yes">Destacado</span>
            </div>
          )}
        </div>
        {data.is_menu_of_the_day && (
          <div className="form-group">
            <label className="form-label" translate="yes">Días disponibles</label>
            <div className={`days-selection ${isMobile ? 'mobile-view' : ''}`}>
              {['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((day) => (
                <label
                  key={day}
                  className={`day-option ${data.available_days.includes(day) ? 'selected' : ''}`}
                  title={day}
                >
                  <input
                    type="checkbox"
                    name="available_days"
                    value={day}
                    checked={data.available_days.includes(day)}
                    onChange={onChangeHandler}
                    className="day-checkbox"
                  />
                  <span translate="no">{isMobile ? day.charAt(0).toUpperCase() : day.charAt(0).toUpperCase() + day.slice(1)}</span>
                </label>
              ))}
            </div>
            {errors.available_days && <span className="error-message" translate="yes">{errors.available_days}</span>}
          </div>
        )}
        <input type="hidden" value={data.cafeteria_id} name="cafeteria_id" />
        {errors.cafeteria_id && <span className="error-message" translate="yes">{errors.cafeteria_id}</span>}
        <button type="submit" className="submit-btn" translate="yes">
          <i className="fas fa-plus-circle"></i> Agregar Item
        </button>
      </form>
    </div>
  );
};

export default Add;