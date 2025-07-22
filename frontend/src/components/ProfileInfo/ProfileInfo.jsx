import React, { useContext, useState } from 'react';
import './ProfileInfo.css'; // We'll create this CSS file
import { Link } from 'react-router-dom';
import StoreContext from '../../context/StoreContext.jsx';

const ProfileInfo = () => {
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    lastName: '',
    email: '',
    phone: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Here you would typically send the data to your backend
    console.log('Updated data:', formData);
    setIsEditingContact(false);
    // Add your update logic here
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
          <label>Nombre*</label>
          <input 
            type="text" 
            name='name'
            value={formData.name}
            onChange={handleInputChange}
            className="editable-field"
          />
        </div>
        
        <div className='form-group'>
          <label>Apellidos*</label>
          <input 
            type="text" 
            name='lastName'
            value={formData.lastName}
            onChange={handleInputChange}
            className="editable-field"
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
              disabled
            />  
          </div>
        </div>

        <button type="submit" className="update-button">
          Actualizar configuración de cuenta
        </button>
      </form>
    </div>
  );
};

export default ProfileInfo;