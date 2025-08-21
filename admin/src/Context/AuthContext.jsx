import { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { Preferences } from '@capacitor/preferences';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState({
    isAuthenticated: false,
    user: null,
    token: null,
  });

  // 🔹 Al montar la app, cargar sesión guardada
  useEffect(() => {
    const checkAuth = async () => {
      const { value: token } = await Preferences.get({ key: 'token' });
      const { value: userStr } = await Preferences.get({ key: 'user' });

      if (token && userStr) {
        const user = JSON.parse(userStr);
        validateToken(token, user);
      }
    };
    checkAuth();
  }, []);

  const validateToken = async (token, userFromStorage) => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/user/validate`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (
        response.data.success &&
        (response.data.user.role === 'admin' ||
          response.data.user.role === 'cafeteria_owner')
      ) {
        setAuth({
          isAuthenticated: true,
          user: response.data.user,
          token,
        });

        // 🔄 actualizar user en Preferences si cambió
        await Preferences.set({
          key: 'user',
          value: JSON.stringify(response.data.user),
        });
      } else {
        logout();
      }
    } catch (error) {
      console.error('Token inválido o expirado', error);
      // Si falla la validación, usamos el user almacenado mientras tanto
      if (userFromStorage) {
        setAuth({
          isAuthenticated: true,
          user: userFromStorage,
          token,
        });
      } else {
        logout();
      }
    }
  };

  const login = async (token, user) => {
    await Preferences.set({ key: 'token', value: token });
    await Preferences.set({ key: 'user', value: JSON.stringify(user) });

    setAuth({
      isAuthenticated: true,
      user,
      token,
    });
  };

  const logout = async () => {
    await Preferences.remove({ key: 'token' });
    await Preferences.remove({ key: 'user' });

    setAuth({
      isAuthenticated: false,
      user: null,
      token: null,
    });
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
