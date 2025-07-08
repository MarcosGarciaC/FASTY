import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../Context/AuthContext';
import axios from 'axios';
import './Coworkers.css';

const Coworkers = () => {
  const { auth } = useContext(AuthContext);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWorkers = async () => {
      const cafeteria_id = localStorage.getItem('cafeteria_id');
      if (!cafeteria_id || !auth.isAuthenticated) {
        setError('No se encontró el ID de la cafetería o no estás autenticado');
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/user/cafeteria/${cafeteria_id}/workers`, {
          headers: { Authorization: `Bearer ${auth.token}` }
        });

        if (response.data.success) {
          setWorkers(response.data.workers);
        } else {
          setError(response.data.message);
        }
      } catch (err) {
        setError('Error al cargar los trabajadores');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchWorkers();
  }, [auth]);

  if (!auth.isAuthenticated || !['admin', 'cafeteria_owner'].includes(auth.user?.role)) {
    return <div className="error-message">No tienes permiso para ver esta página</div>;
  }

  if (loading) {
    return <div className="loading">Cargando trabajadores...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="coworkers-container">
      <h2>Colaboradores de la Cafetería</h2>
      {workers.length === 0 ? (
        <p>No hay trabajadores asociados a esta cafetería.</p>
      ) : (
        <ul className="workers-list">
          {workers.map((worker) => (
            <li key={worker._id} className={`worker-item ${worker.isOwner ? 'owner' : ''}`}>
              <div className="worker-info">
                <span className="worker-name">{worker.full_name}</span>
                <span className="worker-email">{worker.email}</span>
                <span className="worker-role">
                  {worker.isOwner ? 'Propietario' : 'Empleado'}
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