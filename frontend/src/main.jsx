// frontend/src/main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { BrowserRouter } from 'react-router-dom';
import StoreContextProvider from './context/StoreContext.jsx';
import AuthContextProvider from './context/AuthContext.jsx'; // 👈 NUEVO

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <StoreContextProvider>
      <AuthContextProvider>
        <App />
      </AuthContextProvider>
    </StoreContextProvider>
  </BrowserRouter>
);