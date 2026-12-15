import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';

function RutaAdmin() {
  const { usuario, cargandoSesion, esAdmin } = useAuth();

  if (cargandoSesion) {
    return (
      <section className="catalogo-page">
        <div className="catalogo-estado">Verificando permisos...</div>
      </section>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (!esAdmin) {
    return <Navigate to="/catalogo" replace />;
  }

  return <Outlet />;
}

export default RutaAdmin;