import React from 'react';
import './Sidebar.css';
import { NavLink } from 'react-router-dom';

const Sidebar = () => {
  const userType = localStorage.getItem('userType');

  return (
    <div className='sidebar'>
      <div className="sidebar-options">
        {userType !== 'employee' && (
          <NavLink to='/add' className="sidebar-option">
            <i className="fa-solid fa-plus"></i>
            <p>Agregar Artículos</p>
          </NavLink>
        )}
        <NavLink to='/list' className="sidebar-option">
          <i className="fa-solid fa-list"></i>
          <p>Lista de Artículos</p>
        </NavLink>
        <NavLink to='/orders' className="sidebar-option">
          <i className="fa-regular fa-calendar-check"></i>
          <p>Ordenes</p>
        </NavLink>
        {userType !== 'employee' && (
          <NavLink to='/coworkers' className="sidebar-option">
            <i className="fa-solid fa-user-plus"></i>
            <p>Trabajadores</p>
          </NavLink>
        )}
        {userType !== 'employee' && (
          <NavLink to='/promos' className="sidebar-option">
            <i className="fa-solid fa-percent"></i>
            <p>Promociones aplicadas</p>
          </NavLink>
        )}
      </div>
    </div>
  );
};

export default Sidebar;