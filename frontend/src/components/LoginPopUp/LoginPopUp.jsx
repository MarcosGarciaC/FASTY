import React, { useContext, useEffect, useState } from 'react';
import "./LoginPopUp.css";
import { StoreContext } from '../../context/StoreContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye } from '@fortawesome/free-regular-svg-icons';
import { faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { assets } from '../../assets/assets';
import axios from "axios";
import { useNavigate } from "react-router-dom";

const LoginPopUp = ({ setShowLogin }) => {
  const { url, setToken } = useContext(StoreContext);
  const navigate = useNavigate();

  const [currState, setCurrState] = useState("Login");
  const [isLoading, setIsLoading] = useState(false); // Nuevo estado para controlar la carga
  const [data, setData] = useState({
    email: "",
    password: "",
    full_name: "",
    phone: "",
    role: "student"
  });

  // Controles UI
  const [showPhone, setShowPhone] = useState(false);
  const [showEmail, setShowEmail] = useState(false);

  // Nuevo: campo contraseña en Sign Up
  const [showSignUpPasswordField, setShowSignUpPasswordField] = useState(false);

  // Nuevo: visibilidad de texto de contraseña (icono de ojo)
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [emailError, setEmailError] = useState(false);

  const onChangeHandler = (event) => {
    const { name, value } = event.target;
    setData(prevData => ({ ...prevData, [name]: value }));

    if (name === "email") {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@(gmail\.com|std\.uni\.edu\.ni)$/;
      const isInvalid = !emailRegex.test(value);
      setEmailError(isInvalid);

      if (currState === "Sign Up") {
        if (value.trim().length > 0 && !isInvalid) {
          setShowSignUpPasswordField(true);
        } else {
          setShowSignUpPasswordField(false);
        }
      }
    }

    if (currState === "Sign Up") {
      if (name === "full_name" && value.trim().length > 0) {
        setShowPhone(true);
      }
      if (name === "phone" && value.trim().length > 0) {
        setShowEmail(true);
      }
    }
  };

  const onLogin = async (event) => {
    event.preventDefault();

    if (emailError) {
      alert("Por favor, ingresa un correo electrónico válido que sea institucional");
      return;
    }

    setIsLoading(true); // Activar estado de carga

    let newUrl = url;
    if (currState === "Login") {
      newUrl += "/api/user/login";
    } else {
      newUrl += "/api/user/register";
    }

    try {
      const response = await axios.post(newUrl, {
        ...data,
        ...(currState === "Sign Up" && { full_name: data.full_name, phone: data.phone, role: data.role })
      });

      if (response.data.success) {
        if (response.data.token) {
          setToken(response.data.token);
          localStorage.setItem("token", response.data.token);

          if (response.data.user && response.data.user._id) {
            localStorage.setItem("user_id", response.data.user._id);
          }

          if (response.data.user) {
            localStorage.setItem("user", JSON.stringify(response.data.user));
          }

          alert("Inicio de sesión exitoso");
          setTimeout(() => {
            window.location.reload();
          }, 100);

          setShowLogin(false);
        } else {
          alert("✅ Registro exitoso. Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.");
          setShowLogin(false);
          navigate('/verify-user');
        }
      } else {
        // Verificar si el mensaje indica que el usuario no está verificado
        if (response.data.message === "Debes confirmar tu correo para iniciar sesión") {
          alert("Por favor, verifica tu correo electrónico para activar tu cuenta.");
          setTimeout(() => {
            setShowLogin(false);
            navigate('/verify-user');
          }, 1000);
        } else {
          alert(response.data.message);
        }
      }
    } catch (error) {
      alert("Error al iniciar sesión o registrarse.");
      console.error(error);
    } finally {
      setIsLoading(false); // Desactivar estado de carga
    }
  };

  const handleForgotPasswordClick = () => {
    setShowLogin(false);
    navigate('/forgot-password');
  };

  useEffect(() => {
    setData({
      email: "",
      password: "",
      full_name: "",
      phone: "",
      role: "student"
    });
    setShowPhone(false);
    setShowEmail(false);
    setShowSignUpPasswordField(false);
    setEmailError(false);
    setPasswordVisible(false);
  }, [currState]);

  return (
    <div className='login-popup'>
      <form onSubmit={onLogin} className="login-popup-container" aria-label="Formulario de login">
        <div className="login-popup-title">
          <i
            onClick={() => setShowLogin(false)}
            className="fa-solid fa-xmark"
            aria-label="Cerrar ventana de inicio de sesión"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowLogin(false); }}
          />
          <p className='Fasty_name'>FASTY</p>
        </div>

        <img src={assets.fasty_logo} alt="Fasty Logo" className='logo' />

        <div className='login-popup-inputs'>
          {currState === "Sign Up" && (
            <>
              <input
                type="text"
                name="full_name"
                onChange={onChangeHandler}
                value={data.full_name}
                placeholder="Nombre completo"
                required
                className={`input-field ${data.full_name.trim().length > 0 ? 'filled' : ''}`}
              />

              <select
                name="role"
                onChange={onChangeHandler}
                value={data.role}
                required
                className={`input-field ${data.role ? 'filled' : ''}`}
              >
                <option value="student">Estudiante</option>
                <option value="professor">Profesor</option>
                <option value="admin_worker">Personal Administrativo</option>
              </select>

              {showPhone && (
                <input
                  type="text"
                  name="phone"
                  onChange={onChangeHandler}
                  value={data.phone}
                  placeholder="Número de teléfono"
                  required
                  className={`input-field ${data.phone.trim().length > 0 ? 'filled' : ''}`}
                />
              )}

              {showEmail && (
                <>
                  <input
                    type="text"
                    name="email"
                    onChange={onChangeHandler}
                    value={data.email}
                    placeholder="Correo (@std.uni.edu.ni)"
                    required
                    className={`input-field ${data.email.trim().length > 0 ? 'filled' : ''} ${emailError ? 'error' : ''}`}
                  />
                  {emailError && (
                    <p className="email-error">El correo debe ser institucional "terminar en @std.uni.edu.ni"</p>
                  )}
                </>
              )}

              {showSignUpPasswordField && (
                <div className="password-container">
                  <input
                    type={passwordVisible ? "text" : "password"}
                    name="password"
                    onChange={onChangeHandler}
                    value={data.password}
                    placeholder="Contraseña"
                    required
                    className={`input-field ${data.password.trim().length > 0 ? 'filled' : ''}`}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setPasswordVisible(prev => !prev)}
                    aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    title={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    <FontAwesomeIcon icon={passwordVisible ? faEyeSlash : faEye} />
                  </button>
                </div>
              )}
            </>
          )}

          {currState === "Login" && (
            <>
              <input
                type="text"
                name="email"
                onChange={onChangeHandler}
                value={data.email}
                placeholder="Correo (@std.uni.edu.ni)"
                required
                className={`input-field ${data.email.trim().length > 0 ? 'filled' : ''} ${emailError ? 'error' : ''}`}
              />
              {emailError && (
                <p className="email-error">El correo debe terminar en @std.uni.edu.ni</p>
              )}

              <div className="password-container">
                <input
                  type={passwordVisible ? "text" : "password"}
                  name="password"
                  onChange={onChangeHandler}
                  value={data.password}
                  placeholder="Contraseña"
                  required
                  className={`input-field ${data.password.trim().length > 0 ? 'filled' : ''}`}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setPasswordVisible(prev => !prev)}
                  aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  title={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  <FontAwesomeIcon icon={passwordVisible ? faEyeSlash : faEye} />
                </button>
              </div>

              <span
                onClick={handleForgotPasswordClick}
                className="forgot-password"
                role="button"
                aria-label="Recuperar contraseña"
              >
                ¿Olvidaste tu contraseña?
              </span>
            </>
          )}
        </div>

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Cargando..." : currState === "Sign Up" ? "Regístrarse" : "Iniciar sesión"}
        </button>

        <p className="signup-prompt">
          {currState === "Login" ? (
            <>¿No tienes una cuenta? <span onClick={() => setCurrState('Sign Up')}>Regístrarse</span></>
          ) : (
            <>¿Ya tienes una cuenta? <span onClick={() => setCurrState('Login')}>Iniciar sesión</span></>
          )}
        </p>

        <div className="login-popup-condition">
          <p>Al continuar, aceptas las Condiciones de uso y la Política de privacidad de FASTY.</p>
        </div>
      </form>
    </div>
  );
};

export default LoginPopUp;