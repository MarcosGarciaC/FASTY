import React, { useContext } from 'react';
import './Header.css';
import { useNavigate } from 'react-router-dom';
import { StoreContext } from '../../context/StoreContext'; // Adjust the path to your StoreContext

const Header = () => {
  const { setToken } = useContext(StoreContext); // Access setToken from context
  const navigate = useNavigate(); // Initialize navigate hook

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user_id");
    setToken("");
    localStorage.clear();
    alert('Cierre de sesión exitoso');
    setTimeout(() => {
      window.location.reload();
    }, 100);
    navigate("/");
  };

  return (
    <div className='header'>
      <div className="header-contents">
        <h2 className='transX'>
          <em></em> <strong>¿PROBLEMAS CON EL CARRITO?</strong> <em></em> <strong></strong>
        </h2>
        <div className='transX'>
          <p>Si no puedes agregar comidas al carrito por cafeterias múltiples, cierra sesión y vuelve a iniciar</p>
          <button onClick={logout}>Cerrar sesión</button>
        </div>
      </div>
    </div>
  );
};

export default Header;