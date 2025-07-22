import React, { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { StoreContext } from "../../context/StoreContext";
import "./ResetPassword.css";

const ResetPassword = () => {
  const { url } = useContext(StoreContext);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const query = new URLSearchParams(location.search);
  const token = query.get("token");
  const email = query.get("email");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${url}/api/user/reset-password`, {
        token,
        email,
        password,
      });
      setMessage(res.data.message || "Contraseña actualizada.");
      setTimeout(() => navigate("/"), 3000);
    } catch (err) {
      setMessage("Error al actualizar la contraseña.");
    }
  };

  if (!token || !email) {
    return <p>Enlace inválido o expirado.</p>;
  }

  return (
    <div className="reset-password-container">
      <h2>Restablecer Contraseña</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="password"
          placeholder="Nueva contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">Actualizar</button>
      </form>
      {message && <p className="info-message">{message}</p>}
    </div>
  );
};

export default ResetPassword;
