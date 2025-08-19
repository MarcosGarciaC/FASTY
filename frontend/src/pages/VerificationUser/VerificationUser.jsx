import React, { useEffect, useState } from 'react';
import './VerificationUser.css';

const VerificationUser = () => {
  const [role, setRole] = useState('');

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.role) {
      setRole(user.role);
    }
  }, []);

  return (
    <div className="verification-container">
      <div className="verification-card">
        <img 
          src="https://fastynn.netlify.app/assets/fasty_logo-BL5_-Dqk.png" 
          alt="Fasty Logo" 
          className="verification-logo"
        />
        <h2 className="verification-title">
          Verifica tu cuenta
        </h2>
        <p className="verification-message">
          {role === 'student' 
            ? 'Por favor, revisa tu bandeja de entrada de Outlook estudiantil para verificar tu cuenta.'
            : 'Por favor, revisa tu bandeja de entrada para verificar tu cuenta.'}
        </p>
        <p className="verification-note">
          Si no encuentras el correo, revisa tu carpeta de spam o correo no deseado.
        </p>
      </div>
    </div>
  );
};

export default VerificationUser;