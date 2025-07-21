import React, { useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import validator from "validator";
import "./ProfileInfo.css";

const ProfileInfo = () => {
  const { url, token } = useContext(StoreContext);
  const user = (() => {
    try {
      return localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
    } catch (e) {
      console.error("Error parsing user from localStorage:", e);
      return null;
    }
  })();

  if (!user || !token) {
    return <div className="text-red-500 text-center">Por favor, inicia sesión para ver esta página.</div>;
  }

  // Datos del perfil
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  // Datos de la contraseña
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Estados para perfil
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Estados para contraseña
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isLoadingPassword, setIsLoadingPassword] = useState(false);

  // Manejo de cambios en perfil
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
    setProfileError("");
    setProfileSuccess("");
  };

  // Manejo de cambios en contraseña
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    setPasswordError("");
    setPasswordSuccess("");
  };

  // Envío formulario perfil
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setIsLoadingProfile(true);

    if (!profileData.full_name.trim()) {
      setProfileError("El nombre completo es requerido");
      setIsLoadingProfile(false);
      return;
    }

    if (!validator.isEmail(profileData.email)) {
      setProfileError("Por favor, ingresa un correo electrónico válido");
      setIsLoadingProfile(false);
      return;
    }

    if (profileData.phone && !validator.isMobilePhone(profileData.phone, "any")) {
      setProfileError("Por favor, ingresa un número de teléfono válido");
      setIsLoadingProfile(false);
      return;
    }

    try {
      const response = await axios.put(`${url}/api/user/update-profile`, profileData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        const updatedUser = {
          ...user,
          full_name: response.data.user.full_name,
          email: response.data.user.email,
          phone: response.data.user.phone,
          status: response.data.user.status,
        };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setProfileSuccess(response.data.message);
      } else {
        setProfileError(response.data.message);
      }
    } catch (error) {
      console.error("Error al actualizar perfil:", error);
      setProfileError(error.response?.data?.message || "Error al conectar con el servidor");
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Envío formulario contraseña
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");
    setIsLoadingPassword(true);

    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordError("Todos los campos de contraseña son obligatorios");
      setIsLoadingPassword(false);
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("La nueva contraseña debe tener al menos 8 caracteres");
      setIsLoadingPassword(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden");
      setIsLoadingPassword(false);
      return;
    }

    try {
      const response = await axios.put(
        `${url}/api/user/update-password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setPasswordSuccess(response.data.message);
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        setPasswordError(response.data.message);
      }
    } catch (error) {
      console.error("Error al cambiar contraseña:", error);
      setPasswordError(error.response?.data?.message || "Error al conectar con el servidor");
    } finally {
      setIsLoadingPassword(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center">Editar Perfil</h2>

      <form onSubmit={handleProfileSubmit} className="space-y-4">
        <div className="input-box">
          <label htmlFor="full_name">Nombre Completo</label>
          <input
            id="full_name"
            type="text"
            name="full_name"
            value={profileData.full_name}
            onChange={handleProfileChange}
            required
          />
        </div>
        <div className="input-box">
          <label htmlFor="email">Correo Electrónico</label>
          <input
            id="email"
            type="email"
            name="email"
            value={profileData.email}
            onChange={handleProfileChange}
            required
          />
        </div>
        <div className="input-box">
          <label htmlFor="phone">Número de Teléfono</label>
          <input
            id="phone"
            type="tel"
            name="phone"
            value={profileData.phone}
            onChange={handleProfileChange}
          />
        </div>
        <button
          type="submit"
          disabled={isLoadingProfile}
          className="w-full bg-blue-500 text-white py-2 rounded-md hover:bg-blue-600 transition"
        >
          {isLoadingProfile ? "Actualizando..." : "Actualizar Perfil"}
        </button>
      </form>

      <hr className="my-8" />

      <h3 className="text-xl font-bold mb-4">Actualizar Contraseña</h3>
      <form onSubmit={handlePasswordSubmit} className="space-y-4">
        <div className="input-box">
          <label htmlFor="currentPassword">Contraseña Actual</label>
          <input
            id="currentPassword"
            type="password"
            name="currentPassword"
            value={passwordData.currentPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div className="input-box">
          <label htmlFor="newPassword">Nueva Contraseña</label>
          <input
            id="newPassword"
            type="password"
            name="newPassword"
            value={passwordData.newPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div className="input-box">
          <label htmlFor="confirmPassword">Confirmar Nueva Contraseña</label>
          <input
            id="confirmPassword"
            type="password"
            name="confirmPassword"
            value={passwordData.confirmPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <button
          type="submit"
          disabled={isLoadingPassword}
          className="w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition"
        >
          {isLoadingPassword ? "Actualizando..." : "Cambiar Contraseña"}
        </button>
      </form>

      {profileError && <p className="text-red-500 text-sm mt-4">{profileError}</p>}
      {profileSuccess && <p className="text-green-500 text-sm mt-4">{profileSuccess}</p>}

      {passwordError && <p className="text-red-500 text-sm mt-4">{passwordError}</p>}
      {passwordSuccess && <p className="text-green-500 text-sm mt-4">{passwordSuccess}</p>}
    </div>
  );
};

export default ProfileInfo;
