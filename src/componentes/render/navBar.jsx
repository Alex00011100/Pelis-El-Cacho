import { Link, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { FavoritosContext } from '../../context/favoritosContext.jsx';
import { AuthContext } from '../../context/authContext.jsx';
import '../../estilos/navBar.css';
import logoPelis from '../../assets/logo.png';

function NavBar() {
  const { favoritos } = useContext(FavoritosContext);
  const { usuario, logOut } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = async (e) => {
    e.preventDefault();
    await logOut();
    navigate('/login');
  };

  return (
    <nav className="navbar">
        <Link className="navbar__marca" to="/catalogo">
         <img
          src={logoPelis}
          alt="Pelis El Cacho"
          className="navbar__logo"
         />
        </Link>
      <ul className="navbar__lista">
        <li className="navbar__item">
          <Link className="navbar__link" to="/catalogo">
            Catálogo
          </Link>
        </li>

        <li className="navbar__item">
          <Link className="navbar__link" to="/favoritos">
            Favoritos ({favoritos.length})
          </Link>
        </li>

        <li className="navbar__item">
          <Link className="navbar__link" to="/documentacion">
            Documentación
          </Link>
        </li>

        {usuario ? (
          <>

            <li className="navbar__item">
              <Link
                className="navbar__link navbar__link--destacado"
                to="/login"
                onClick={handleLogout}
              >
                Cerrar Sesión ({usuario.nombre || usuario.email})
              </Link>
              {/* botón engranaje */}
              <Link
  to="/opciones"
  className="navbar__opciones-btn"
  title="Opciones de cuenta"
  aria-label="Opciones de cuenta"
>
  ⚙
</Link>
            </li>
          </>
        ) : (
          <li className="navbar__item">
            <Link
              className="navbar__link navbar__link--destacado"
              to="/login"
            >
              Inicio de sesión
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default NavBar;