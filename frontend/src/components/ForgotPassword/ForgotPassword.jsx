import React, { useState, useContext } from "react";
import axios from "axios";
import { StoreContext } from "../../context/StoreContext";
import "./ForgotPassword.css";

const ForgotPassword = () => {
  const { url } = useContext(StoreContext);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${url}/api/user/forgot-password`, { email });
      setMessage(res.data.message || "Revisa tu correo para continuar.");
    } catch (err) {
      setMessage("Error al enviar el correo. Intenta nuevamente.");
    }
  };

  return (
    <div className="forgot-password-container">
      <h2>Recuperar Contraseña</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Ingresa tu correo institucional"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit">Enviar enlace</button>
      </form>
      {message && <p className="info-message">{message}</p>}
    </div>
  );
};

export default ForgotPassword;
