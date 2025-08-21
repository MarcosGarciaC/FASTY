import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '../../Context/AuthContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye } from '@fortawesome/free-regular-svg-icons';
import { faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isEmployeeLogin, setIsEmployeeLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const endpoint = isEmployeeLogin
      ? `${import.meta.env.VITE_API_BASE_URL}/api/collaborators/login`
      : `${import.meta.env.VITE_API_BASE_URL}/api/user/login`;

    try {
      const response = await axios.post(endpoint, { email, password });

      if (response.data.success) {
        const user = isEmployeeLogin ? response.data.collaborator : response.data.user;

        if (isEmployeeLogin && user.role !== 'cafeteria_employee') {
          toast.error('Acceso restringido: Solo para empleados de cafetería');
          setLoading(false);
          return;
        } else if (!isEmployeeLogin && !['admin', 'cafeteria_owner'].includes(user.role)) {
          toast.error('Acceso restringido: Solo para administradores y dueños de cafetería');
          setLoading(false);
          return;
        }

        login(response.data.token, user);

        // 🚀 Registrar token FCM del dispositivo
        if (user && user._id) {
          const cafeteriaId = user.cafetin_id || localStorage.getItem("cafeteria_id") || null;
          registerPush(user._id, cafeteriaId);
        }


        if (rememberMe) {
          localStorage.setItem('rememberMe', 'true');
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('user', JSON.stringify(user));
          localStorage.setItem('userType', isEmployeeLogin ? 'employee' : 'admin_owner');
          if (isEmployeeLogin && user.cafetin_id) {
            localStorage.setItem('cafeteria_id', user.cafetin_id);
          }
        } else {
          localStorage.setItem('userType', isEmployeeLogin ? 'employee' : 'admin_owner');
          if (isEmployeeLogin && user.cafetin_id) {
            localStorage.setItem('cafeteria_id', user.cafetin_id);
          }
        }

        const cafeteriaId = user.cafetin_id || localStorage.getItem("cafeteria_id") || null;
        registerPush(user._id, cafeteriaId);

        navigate('/dashboard');
        toast.success(`Bienvenido ${user.full_name || ''}`);
      } else {
        toast.error(response.data.message || 'Credenciales incorrectas');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al iniciar sesión');
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleLoginType = () => {
    setIsEmployeeLogin(!isEmployeeLogin);
    setEmail('');
    setPassword('');
    setRememberMe(false);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2 className="login-title">
          {isEmployeeLogin ? 'Iniciar Sesión (Trabajador)' : 'Iniciar Sesión'}
        </h2>
        <form onSubmit={handleSubmit} className="login-form">
          {/* La parte del Email */}
          <div className="form-group">
            <label htmlFor="email" className="form-label">Correo Electrónico</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              placeholder={isEmployeeLogin ? 'empleado@example.com' : 'admin@example.com'}
              required
            />
          </div>

          {/* La parte de contraseña con mostrar/ocultar */}
          <div className="form-group password-field">
            <label htmlFor="password" className="form-label">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
              </button>
            </div>
          </div>

          {/* La parte de recordarme */}
          <div className="form-options">
            <label className="remember-me">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Recordarme</span>
            </label>
          </div>

          {/* Botón de login */}
          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Cargando...' : 'Ingresar'}
          </button>

          {/* Cambiar tipo de login */}
          <div className="register-link">
            <div className="employee__login">
              <a
                className="login-as__employee"
                onClick={toggleLoginType}
                style={{ cursor: 'pointer' }}
              >
                {isEmployeeLogin ? 'Ingresa como administrador/dueño' : 'Ingresa como trabajador'}
              </a>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;