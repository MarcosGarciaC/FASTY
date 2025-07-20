import React, { useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import validator from "validator";
import "./ProfileInfo.css";

const ProfileInfo = () => {
  const { url, token, setToken } = useContext(StoreContext);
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

  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    console.log("API Base URL:", url);
    console.log("Token:", token);
    console.log("User ID:", user._id);
    console.log("Form Data:", formData);

    // Validar campos del perfil
    if (!formData.full_name.trim()) {
      setError("El nombre completo es requerido");
      setIsLoading(false);
      return;
    }

    if (!validator.isEmail(formData.email)) {
      setError("Por favor, ingresa un correo electrónico válido");
      setIsLoading(false);
      return;
    }

    if (formData.phone && !validator.isMobilePhone(formData.phone, "any")) {
      setError("Por favor, ingresa un número de teléfono válido");
      setIsLoading(false);
      return;
    }

    // Validar campos de contraseña solo si se proporcionan valores no vacíos
    const isPasswordUpdate = formData.currentPassword.trim() !== "" || formData.newPassword.trim() !== "" || formData.confirmPassword.trim() !== "";
    if (isPasswordUpdate) {
      if (!formData.currentPassword.trim()) {
        setError("La contraseña actual es requerida");
        setIsLoading(false);
        return;
      }

      if (!formData.newPassword.trim() || formData.newPassword.length < 8) {
        setError("La nueva contraseña debe tener al menos 8 caracteres");
        setIsLoading(false);
        return;
      }

      if (formData.newPassword !== formData.confirmPassword) {
        setError("Las contraseñas no coinciden");
        setIsLoading(false);
        return;
      }
    }

    // Verificar si el perfil ha cambiado
    const profileChanged =
      formData.full_name !== user.full_name ||
      formData.email !== user.email ||
      formData.phone !== user.phone;

    if (!profileChanged && !isPasswordUpdate) {
      setError("No se han proporcionado cambios para actualizar");
      setIsLoading(false);
      return;
    }

    try {
      console.log("Enviando solicitud a:", `${url}/api/user/update`);
      const response = await axios.post(
        `${url}/api/user/update`,
        {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          ...(isPasswordUpdate && {
            currentPassword: formData.currentPassword,
            newPassword: formData.newPassword,
          }),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        const updatedUser = {
          ...user,
          full_name: response.data.user.full_name,
          email: response.data.user.email,
          phone: response.data.user.phone,
          status: response.data.user.status,
        };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setSuccess(response.data.message);

        if (response.data.user.status === "pending") {
          setToken("");
          localStorage.removeItem("token");
        }

        if (isPasswordUpdate) {
          setFormData((prev) => ({
            ...prev,
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          }));
        }
      } else {
        setError(response.data.message || "Error al actualizar el perfil o la contraseña");
      }
    } catch (error) {
      console.error("Error al actualizar perfil o contraseña:", {
        mensaje: error.message,
        respuesta: error.response?.data,
        estado: error.response?.status,
        encabezados: error.response?.headers,
        config: error.config,
      });
      setError(error.response?.data?.message || "Error al conectar con el servidor");
    } finally {
      setIsLoading(false);
    }
  };

  console.log("Rendering ProfileInfo component, user:", user);
  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center">Editar Perfil</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="input-box">
          <label htmlFor="full_name" className="text-sm">
            Nombre Completo
          </label>
          <input
            type="text"
            id="full_name"
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Ingresa tu nombre completo"
          />
        </div>
        <div className="input-box">
          <label htmlFor="email" className="text-sm">
            Correo Electrónico
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Ingresa tu correo electrónico"
          />
        </div>
        <div className="input-box">
          <label htmlFor="phone" className="text-sm">
            Número de Teléfono
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Ingresa tu número de teléfono"
          />
        </div>
        <div className="input-box">
          <label htmlFor="currentPassword" className="text-sm">
            Contraseña Actual
          </label>
          <input
            type="password"
            id="currentPassword"
            name="currentPassword"
            value={formData.currentPassword}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Ingresa tu contraseña actual (opcional)"
          />
        </div>
        <div className="input-box">
          <label htmlFor="newPassword" className="text-sm">
            Nueva Contraseña
          </label>
          <input
            type="password"
            id="newPassword"
            name="newPassword"
            value={formData.newPassword}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Ingresa tu nueva contraseña (opcional)"
          />
        </div>
        <div className="input-box">
          <label htmlFor="confirmPassword" className="text-sm">
            Confirmar Nueva Contraseña
          </label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md"
            placeholder="Confirma tu nueva contraseña (opcional)"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className={`w-full bg-red-500 text-black py-2 px-4 rounded-md hover:bg-red-600 transition duration-300 ${
            isLoading ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          {isLoading ? "Actualizando..." : "Actualizar Perfil"}
        </button>
      </form>

      {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
      {success && <p className="text-green-500 text-sm mt-4">{success}</p>}
    </div>
  );
};

export default ProfileInfo;