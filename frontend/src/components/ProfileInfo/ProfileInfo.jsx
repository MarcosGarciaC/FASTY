import React, { useState, useEffect } from 'react';
import './ProfileInfo.css';
import { Link } from 'react-router-dom';
import axios from 'axios';

const ProfileInfo = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Obtener la URL base de las variables de entorno
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

  // Cargar datos del usuario al montar el componente
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const user = localStorage.getItem("user") 
          ? JSON.parse(localStorage.getItem("user")) 
          : null;
        
        if (user) {
          setFormData(prev => ({
            ...prev,
            full_name: user.full_name || '',
            email: user.email || '',
            phone: user.phone || ''
          }));
        }
      } catch (error) {
        console.error("Error cargando datos del usuario:", error);
      }
    };
    
    loadUserData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');
    
    try {
      // Validación básica
      if (!formData.password) {
        setMessage('Debes ingresar tu contraseña actual para confirmar los cambios');
        setIsLoading(false);
        return;
      }

      const response = await axios.post(`${apiUrl}/api/user/update-profile`, {
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        phone: formData.phone
      });

      if (response.data.success) {
        setMessage('Perfil actualizado exitosamente');
        
        // Actualizar datos en localStorage
        const user = localStorage.getItem("user") 
          ? JSON.parse(localStorage.getItem("user")) 
          : {};
        
        const updatedUser = {
          ...user,
          full_name: formData.full_name,
          phone: formData.phone
        };
        
        localStorage.setItem("user", JSON.stringify(updatedUser));
        
        // Limpiar campo de contraseña
        setFormData(prev => ({ ...prev, password: '' }));
      } else {
        setMessage(response.data.message || 'Error al actualizar el perfil');
      }
    } catch (error) {
      console.error("Error actualizando perfil:", error);
      const errorMessage = error.response?.data?.message || 
                         error.message || 
                         'Error al conectar con el servidor';
      setMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='profile-info'> 
      <div className="profile-info__header">
        <Link to={'/'} className="back-button">
          <i className="fa-solid fa-arrow-left"></i>
        </Link>
        <h1>Configuración de cuenta</h1> 
      </div> 

      <form className="profile-info__form" onSubmit={handleSubmit}>
        <div className='form-group'>
          <label>Nombre completo*</label>
          <input 
            type="text" 
            name='full_name'
            value={formData.full_name}
            onChange={handleInputChange}
            className="editable-field"
            required
            minLength="3"
          />
        </div>
        
        <div className='form-group'>
          <label>Correo electrónico*</label>
          <div className="input-with-button">
            <input 
              type="email" 
              name='email'
              value={formData.email}
              onChange={handleInputChange}
              disabled
              className="disabled-field"
            />
          </div>
        </div>
        
        <div className='form-group'>
          <label>Número de teléfono</label>
          <div className="input-with-button phone-input">
            <input 
              type="tel" 
              name='phone'
              value={formData.phone}
              onChange={handleInputChange}
              pattern="[0-9]{8}"
              title="Ingresa un número de teléfono válido (8 dígitos)"
            />  
          </div>
        </div>

        <div className='form-group'>
          <label>Contraseña actual* (para verificar)</label>
          <input 
            type="password" 
            name='password'
            value={formData.password}
            onChange={handleInputChange}
            className="editable-field"
            required
            minLength="8"
          />
        </div>

        {message && (
          <div style={{ 
            color: message.includes('éxito') ? 'green' : 'red',
            margin: '10px 0',
            fontSize: '0.9rem'
          }}>
            {message}
          </div>
        )}

        <button 
          type="submit" 
          className="update-button"
          disabled={isLoading}
        >
          {isLoading ? 'Actualizando...' : 'Actualizar configuración de cuenta'}
        </button>
      </form>
    </div>
  );
};

export default ProfileInfo;