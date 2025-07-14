import React, { useState, useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import axios from 'axios';
import './AddCollaborator.css';

const AddCollaborator = ({ onSuccess }) => {
  const { auth } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = 'El nombre es requerido';
    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Correo inválido';
    }
    if (formData.password.length < 8) {
      newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
    }
    if (formData.phone && !/^\+505[578][0-9]{7}$/.test(formData.phone)) {
      newErrors.phone = 'Número de teléfono inválido. Debe ser un número de Nicaragua (ej. +50587654321)';
    }
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    try {
      const cafetin_id = localStorage.getItem('cafeteria_id');
      if (!cafetin_id) {
        setMessage('Error: No se encontró el ID de la cafetería');
        setIsSubmitting(false);
        return;
      }

      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/collaborators/register`,
        { ...formData, cafetin_id },
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );

      if (response.data.success) {
        setMessage('Colaborador registrado exitosamente. Ya puede iniciar sesión.');
        setFormData({ full_name: '', email: '', password: '', phone: '' });
        if (onSuccess) onSuccess(); // Trigger refresh of workers list
      } else {
        setMessage(response.data.message || 'Error al registrar el colaborador');
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error al registrar el colaborador');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!auth.isAuthenticated || !['admin', 'cafeteria_owner'].includes(auth.user?.role)) {
    return <div className="error-message">No tienes permiso para agregar colaboradores</div>;
  }

  return (
    <div className="add-form-container">
      <h2>Agregar Nuevo Colaborador</h2>
      {message && <div className={`message ${message.includes('éxito') ? 'success' : 'error'}`}>{message}</div>}
      <form className="collaborator-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="full_name">Nombre Completo</label>
            <input
              type="text"
              id="full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              className={errors.full_name ? 'invalid' : ''}
            />
            {errors.full_name && <span className="error">{errors.full_name}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="email">Correo Electrónico</label>
            <input
              type="text"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? 'invalid' : ''}
            />
            {errors.email && <span className="error">{errors.email}</span>}
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? 'invalid' : ''}
            />
            {errors.password && <span className="error">{errors.password}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="phone">Teléfono</label>
            <input
              type="text"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className={errors.phone ? 'invalid' : ''}
              placeholder="+50587654321"
            />
            {errors.phone && <span className="error">{errors.phone}</span>}
          </div>
        </div>
        <button type="submit" className="submit-btn" disabled={isSubmitting}>
          {isSubmitting ? 'Registrando...' : 'Registrar Colaborador'}
        </button>
      </form>
    </div>
  );
};

export default AddCollaborator;