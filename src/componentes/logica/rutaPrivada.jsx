import { useContext } from 'react';
import { AuthContext } from '../../context/authContext.jsx';
import { Navigate, Outlet } from 'react-router-dom';

const RutaPrivada = ({rolesPermitidos}) => {
    const { usuario } = useContext(AuthContext);
    if(!usuario) {
        return <Navigate to="/login" replace />; // Acceso denegado, redirige a la página de login
    }
    if(rolesPermitidos && !rolesPermitidos.includes(usuario.rol)){
        return <Navigate to="/no-autorizado" replace /> // Si tiene rol pero no acceso a esa pantalla
    }
    return <Outlet />; // Usuario autenticado
};
export default RutaPrivada;