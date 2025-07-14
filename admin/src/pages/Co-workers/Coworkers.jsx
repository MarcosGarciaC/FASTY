import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import axios from 'axios';
import AddCollaborator from '../../components/AddCollaborator/AddCollaborator';
import './Coworkers.css';

const Coworkers = () => {
  const { auth } = useContext(AuthContext);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const fetchWorkers = async () => {
    const cafeteria_id = localStorage.getItem('cafeteria_id');
    console.log('Cafeteria ID:', cafeteria_id);
    console.log('Auth Token:', auth.token);
    console.log('API URL:', `${import.meta.env.VITE_API_BASE_URL}/api/collaborators/cafeteria/${cafeteria_id}`);

    if (!cafeteria_id || !auth.isAuthenticated) {
      setError('No se encontró el ID de la cafetería o no estás autenticado');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/collaborators/cafeteria/${cafeteria_id}`, {
        headers: { Authorization: `Bearer ${auth.token}` }
      });

      if (response.data.success) {
        setWorkers(response.data.workers);
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(`Error al cargar los trabajadores: ${err.message}`);
      console.error('Fetch Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (collaboratorId) => {
    if (!window.confirm('¿Estás seguro de que deseas desactivar a este colaborador?')) {
      return;
    }

    try {
      const response = await axios.patch(
        `${import.meta.env.VITE_API_BASE_URL}/api/collaborators/deactivate/${collaboratorId}`,
        {},
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );

      if (response.data.success) {
        alert('Colaborador desactivado exitosamente');
        fetchWorkers(); // Refresh the workers list
      } else {
        setError(response.data.message);
      }
    } catch (err) {
      setError(`Error al desactivar el colaborador: ${err.message}`);
      console.error('Deactivate Error:', err);
    }
  };

  useEffect(() => {
    fetchWorkers();
  }, [auth]);

  const handleAddSuccess = () => {
    setShowAddForm(false);
    fetchWorkers(); // Refresh workers list
  };

  if (!auth.isAuthenticated || !['admin', 'cafeteria_owner'].includes(auth.user?.role)) {
    return <div className="error-message">No tienes permiso para ver esta página</div>;
  }

  return (
    <div className="coworkers-container">
      <h2>Colaboradores de la Cafetería</h2>
      <button
        className="submit-btn"
        onClick={() => setShowAddForm(!showAddForm)}
        style={{ marginBottom: '20px' }}
      >
        {showAddForm ? 'Cerrar Formulario' : 'Agregar Colaborador'}
      </button>
      {showAddForm && <AddCollaborator onSuccess={handleAddSuccess} />}
      {loading ? (
        <div className="loading">Cargando trabajadores...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : workers.length === 0 ? (
        <p>No hay trabajadores asociados a esta cafetería.</p>
      ) : (
        <ul className="workers-list">
          {workers.map((worker) => (
            <li unsafe-classnameforstyle key={worker._id} className={`worker-item ${worker.isOwner ? 'owner' : ''}`}>
              <div className="worker-info">
                <span className="worker-name">{worker.full_name}</span>
                <span className="worker-email">{worker.email}</span>
                <span className="worker-phone">{worker.phone || 'No registrado'}</span>
                <span className="worker-role">
                  {worker.isOwner ? 'Propietario' : 'Empleado'}
                  <button className='desactive-btn' onClick={() => handleDeactivate(worker._id)}>
                    <i className="fa-solid fa-user-minus"></i>
                    <span className="btn-text-full">Desactivar empleado</span>
                    <span className="btn-text-short">Desactivar</span>
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Coworkers;