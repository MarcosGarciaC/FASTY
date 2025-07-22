import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ResetPassword.css';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleReset = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/reset-password`, {
        token,
        email,
        password,
      });

      if (res.data.success) {
        setMessage('Contraseña actualizada correctamente. Ahora puedes iniciar sesión.');
        setTimeout(() => navigate('/'), 3000); // redirige a home
      } else {
        setError(res.data.message || 'Ocurrió un error');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error del servidor');
    }
  };

  return (
    <div className="reset-password-container">
      <h2>Restablecer contraseña</h2>

      {message && <p style={{ color: 'green' }}>{message}</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleReset}>
        <div>
          <label>Nueva contraseña:</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div>
          <label>Confirmar contraseña:</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        <button type="submit">Actualizar contraseña</button>
      </form>
    </div>
  );
};

export default ResetPassword;
