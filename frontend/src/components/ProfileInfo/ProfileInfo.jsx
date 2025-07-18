import React, { useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import validator from "validator";
import "./ProfileInfo.css";

const ProfileInfo = () => {
  const { url, token, setToken } = useContext(StoreContext);
  const user = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;

  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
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

    // Basic validation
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

    try {
      const response = await axios.put(
        `${url}/api/user/profile/${user._id}`,
        {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        // Update localStorage with new user data
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...user,
            full_name: response.data.user.full_name,
            email: response.data.user.email,
            phone: response.data.user.phone,
            status: response.data.user.status,
          })
        );

        setSuccess(
          response.data.user.status === "pending"
            ? "Perfil actualizado. Se ha enviado un correo de verificación a tu nuevo email."
            : "Perfil actualizado exitosamente"
        );

        // If email changed, update token as user needs to verify new email
        if (response.data.user.status === "pending") {
          setToken("");
          localStorage.removeItem("token");
        }
      } else {
        setError(response.data.message || "Error al actualizar el perfil");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setError(
        error.response?.data?.message || "Error al actualizar el perfil"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-center">Editar Perfil</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="full_name" className="profile-title">
            Nombre Completo
          </label>
          <input
            type="text"
            id="full_name"
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50"
            placeholder="Ingresa tu nombre completo"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Correo Electrónico
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50"
            placeholder="Ingresa tu correo electrónico"
          />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
            Número de Teléfono
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-500 focus:ring-opacity-50"
            placeholder="Ingresa tu número de teléfono"
          />
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-500 text-sm">{success}</p>}
        <button
          type="submit"
          disabled={isLoading}
          className={`w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition duration-300 ${
            isLoading ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          {isLoading ? "Actualizando..." : "Actualizar Perfil"}
        </button>
      </form>
    </div>
  );
};

export default ProfileInfo;