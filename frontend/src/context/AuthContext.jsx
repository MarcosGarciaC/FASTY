// frontend/src/context/AuthContext.jsx

import React, { createContext, useEffect, useState } from 'react';

export const AuthContext = createContext();

const AuthContextProvider = ({ children }) => {
  const [auth, setAuth] = useState({
    isAuthenticated: false,
    user: null
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setAuth({
        isAuthenticated: true,
        user: JSON.parse(storedUser)
      });
    }
  }, []);

  const login = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setAuth({
      isAuthenticated: true,
      user: userData
    });
  };

  const logout = () => {
    localStorage.removeItem('user');
    setAuth({
      isAuthenticated: false,
      user: null
    });
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContextProvider;
