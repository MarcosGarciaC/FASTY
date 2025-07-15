import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '../../Context/AuthContext';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isEmployeeLogin, setIsEmployeeLogin] = useState(false);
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
    <div className='login'>
      <h>Inicia Sesion en FASTY</h>
      <div className="login-container">
        <div className="login-card">
          <h2 className="login-title">
            {isEmployeeLogin ? 'Iniciar Sesión (Trabajador)' : 'Iniciar Sesión'}
          </h2>
          <form onSubmit={handleSubmit} className="login-form">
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

            <div className="form-group">
              <label htmlFor="password" className="form-label">Contraseña</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                placeholder="••••••••"
                required
              />
            </div>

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

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? 'Cargando...' : 'Ingresar'}
            </button>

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
    </div>
  );
};

export default Login;