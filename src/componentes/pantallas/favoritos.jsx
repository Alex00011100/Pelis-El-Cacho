import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import { useFavoritosContext } from '../../context/favoritosContext.jsx';
import { extraerImdbIdNumerico } from '../logica/peliculasLogica.js';
import Lista from '../render/lista.jsx';
import '../../estilos/catalogo.css';

function Favoritos() {
  const { usuario } = useAuth();
  const { favoritos, cargandoFavoritos, alternarFavorito } = useFavoritosContext();

  const [orden, setOrden] = useState('titulo-asc');
  const [procesandoKey, setProcesandoKey] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');

  const favoritosIds = useMemo(() => {
    const ids = new Set();
    for (const fav of favoritos) {
      if (fav?.id !== undefined && fav?.id !== null) {
        ids.add(Number(fav.id));
      }
      if (fav?.idDb !== undefined && fav?.idDb !== null) {
        ids.add(Number(fav.idDb));
      }
      const imdbNum = extraerImdbIdNumerico(fav?.imdb_id ?? fav?.imdbID);
      if (imdbNum) {
        ids.add(imdbNum);
      }
    }
    return ids;
  }, [favoritos]);

  const handleToggleFavorito = async (pelicula) => {
    setErrorAccion('');
    const key = pelicula.imdbID ?? pelicula.imdb_id ?? pelicula.id;
    setProcesandoKey(key);

    try {
      await alternarFavorito(pelicula);
    } catch (err) {
      console.error('Error al actualizar favorito:', err);
      setErrorAccion('No se pudo actualizar la película en tu lista.');
    } finally {
      setProcesandoKey(null);
    }
  };

  return (
    <section className="catalogo-page">
      <header className="catalogo-header">
        <div>
          <h1 className="catalogo-titulo">Mis favoritos</h1>
          <p className="catalogo-subtitulo">
            {usuario
              ? 'Tus películas guardadas sincronizadas en tu cuenta.'
              : 'Tus películas guardadas en este navegador (modo invitado).'}
          </p>
        </div>

        {favoritos.length > 0 && (
          <div className="catalogo-controles">
            <select
              className="catalogo-orden"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              aria-label="Ordenar favoritos"
            >
              <option value="titulo-asc">Título (A - Z)</option>
              <option value="titulo-desc">Título (Z - A)</option>
              <option value="anio-desc">Año (más recientes)</option>
              <option value="anio-asc">Año (más antiguos)</option>
            </select>
          </div>
        )}
      </header>

      {errorAccion && (
        <div className="catalogo-estado catalogo-estado--error" role="alert">
          {errorAccion}
        </div>
      )}

      {cargandoFavoritos && favoritos.length === 0 && (
        <div className="catalogo-estado">Cargando favoritos...</div>
      )}

      {!cargandoFavoritos && favoritos.length === 0 && (
        <div className="catalogo-estado">
          <p>No tenés películas agregadas a favoritos todavía.</p>
          <Link to="/" className="catalogo-aviso__link">
            Ir al catálogo
          </Link>
        </div>
      )}

      {favoritos.length > 0 && (
        <Lista
          peliculas={favoritos}
          favoritos={favoritos}
          favoritosIds={favoritosIds}
          procesandoKey={procesandoKey}
          onToggleFavorito={handleToggleFavorito}
          orden={orden}
        />
      )}
    </section>
  );
}

export default Favoritos;