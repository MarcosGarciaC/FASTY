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

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });

  const [message, setMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswordUpdate, setShowPasswordUpdate] = useState(false);

  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const user = localStorage.getItem("user")
          ? JSON.parse(localStorage.getItem("user"))
          : null;

        if (user && typeof user === 'object' && user.email) {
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

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    if (!formData.password) {
      setMessage('Debes ingresar tu contraseña actual para confirmar los cambios');
      setIsLoading(false);
      return;
    }

    if (!formData.email || !formData.email.trim()) {
      setMessage('El correo electrónico es requerido');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${apiUrl}/api/user/update-profile`, {
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        phone: formData.phone
      });

      if (response.data.success) {
        setMessage('Perfil actualizado exitosamente');

        const user = localStorage.getItem("user")
          ? JSON.parse(localStorage.getItem("user"))
          : {};

        const updatedUser = {
          ...user,
          full_name: formData.full_name,
          phone: formData.phone
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));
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

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setPasswordMessage('');

    const { currentPassword, newPassword, confirmNewPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordMessage('Por favor, completa todos los campos.');
      setIsLoading(false);
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMessage('La nueva contraseña debe tener al menos 8 caracteres.');
      setIsLoading(false);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage('Las contraseñas no coinciden.');
      setIsLoading(false);
      return;
    }

    try {
      const email = formData.email;
      if (!email || !email.trim()) {
        setPasswordMessage('No se encontró el correo electrónico del usuario.');
        setIsLoading(false);
        return;
      }

      console.log('Enviando solicitud con:', { email, currentPassword, newPassword });

      const response = await axios.post(`${apiUrl}/api/user/update-password`, {
        email,
        currentPassword,
        newPassword,
      });

      if (response.data.success) {
        setPasswordMessage('Contraseña actualizada exitosamente.');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmNewPassword: '',
        });
      } else {
        setPasswordMessage(response.data.message || 'Error al actualizar la contraseña.');
      }
    } catch (error) {
      console.error('Error actualizando contraseña:', error);
      console.log('Respuesta del error:', error.response?.data);
      console.log('Estado del error:', error.response?.status);
      setPasswordMessage(error.response?.data?.message || 'Error al conectar con el servidor. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='profile-info'>
      {!showPasswordUpdate && (
        <>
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
              <button
                type="button"
                className="update-password-button"
                onClick={() => setShowPasswordUpdate(true)}
                style={{ marginTop: '0.75rem' }}
              >
                Actualizar contraseña
              </button>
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
        </>
      )}

      {showPasswordUpdate && (
        <>
          <div className="profile-info__header">
            <button
              type="button"
              className="back-button"
              onClick={() => setShowPasswordUpdate(false)}
            >
              <i className="fa-solid fa-arrow-left"></i>
            </button>
            <h1>Actualizar contraseña</h1>
          </div>

          <form className="profile-info__form" onSubmit={handlePasswordSubmit}>
            <div className='form-group'>
              <label>Correo electrónico</label>
              <div className="input-with-button">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled
                  className="disabled-field"
                />
              </div>
            </div>

            <div className='form-group'>
              <label>Contraseña actual</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordInputChange}
                className="editable-field"
                required
              />
              <Link to="/forgot-password" className="forgot-password">¿Olvidaste tu contraseña?</Link>
            </div>

            <div className='form-group'>
              <label>Nueva contraseña</label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordInputChange}
                className="editable-field"
                required
                minLength="8"
              />
            </div>

            <div className='form-group'>
              <label>Confirmar nueva contraseña</label>
              <input
                type="password"
                name="confirmNewPassword"
                value={passwordData.confirmNewPassword}
                onChange={handlePasswordInputChange}
                className="editable-field"
                required
                minLength="8"
              />
            </div>

            {passwordMessage && (
              <div style={{
                color: passwordMessage.includes('éxito') ? 'green' : 'red',
                margin: '10px 0',
                fontSize: '0.9rem'
              }}>
                {passwordMessage}
              </div>
            )}

            <button
              type="submit"
              className="update-password-button"
              disabled={isLoading}
            >
              {isLoading ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default ProfileInfo;