import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFavoritosContext } from '../../context/favoritosContext.jsx';
import {
  extraerImdbIdNumerico,
  obtenerDetalleCombinadoPelicula
} from '../logica/peliculasLogica.js';
import '../../estilos/catalogo.css';
import '../../estilos/detallePelicula.css';

function DetallePelicula() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { favoritos, alternarFavorito } = useFavoritosContext();

  const [pelicula, setPelicula] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [procesandoFav, setProcesandoFav] = useState(false);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError('');

    obtenerDetalleCombinadoPelicula(id)
      .then((data) => {
        if (activo) setPelicula(data);
      })
      .catch((err) => {
        if (activo) setError(err?.message || 'No se pudo cargar la película.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [id]);

  const esFavorita = useMemo(() => {
    const numActual = extraerImdbIdNumerico(pelicula?.imdbID || id);
    return favoritos.some((fav) => {
      if (fav?.imdbID === id || fav?.imdb_id === id) return true;
      const numFav = extraerImdbIdNumerico(fav?.imdb_id ?? fav?.imdbID ?? fav?.id);
      return Boolean(numActual && numFav && numActual === numFav);
    });
  }, [favoritos, id, pelicula?.imdbID]);

  const handleToggleFavorito = async () => {
    if (!pelicula) return;
    setProcesandoFav(true);
    try {
      await alternarFavorito(pelicula);
    } catch (err) {
      console.error('Error al actualizar favorito desde detalle:', err);
    } finally {
      setProcesandoFav(false);
    }
  };

  if (cargando) {
    return (
      <section className="catalogo-page">
        <div className="catalogo-estado">Cargando detalles de la película...</div>
      </section>
    );
  }

  if (error || !pelicula) {
    return (
      <section className="catalogo-page">
        <div className="catalogo-estado catalogo-estado--error" role="alert">
          <p>{error || 'Película no encontrada.'}</p>
          <button
            type="button"
            className="catalogo-buscador__btn"
            onClick={() => navigate(-1)}
          >
            Volver
          </button>
        </div>
      </section>
    );
  }

  const tienePoster = pelicula.Poster && pelicula.Poster !== 'N/A';

  return (
    <section className="catalogo-page">
      <button
        type="button"
        className="detalle-volver"
        onClick={() => navigate(-1)}
      >
        ← Volver
      </button>

      <article className="detalle-card">
        <div className="detalle-poster-wrap">
          {tienePoster ? (
            <img
              src={pelicula.Poster}
              alt={`Póster de ${pelicula.Title}`}
              className="detalle-poster"
            />
          ) : (
            <div className="pelicula-card__sin-poster">Sin póster</div>
          )}
        </div>

        <div className="detalle-info">
          <div className="detalle-encabezado">
            <h1 className="detalle-titulo">{pelicula.Title}</h1>
            {pelicula.imdbRating && pelicula.imdbRating !== 'N/A' && (
              <span className="detalle-rating">IMDb {pelicula.imdbRating}/10</span>
            )}
          </div>

          <p className="detalle-meta">
            {[pelicula.Year, pelicula.Runtime, pelicula.Rated, pelicula.Genre]
              .filter((v) => v && v !== 'N/A')
              .join(' • ')}
          </p>

          {pelicula.Plot && pelicula.Plot !== 'N/A' && (
            <p className="detalle-plot">{pelicula.Plot}</p>
          )}

          <dl className="detalle-datos">
            {pelicula.Director && pelicula.Director !== 'N/A' && (
              <>
                <dt>Dirección</dt>
                <dd>{pelicula.Director}</dd>
              </>
            )}
            {pelicula.Actors && pelicula.Actors !== 'N/A' && (
              <>
                <dt>Reparto</dt>
                <dd>{pelicula.Actors}</dd>
              </>
            )}
            {pelicula.Country && pelicula.Country !== 'N/A' && (
              <>
                <dt>País / Idioma</dt>
                <dd>{[pelicula.Country, pelicula.Language].filter((v) => v && v !== 'N/A').join(' — ')}</dd>
              </>
            )}
            {pelicula.Awards && pelicula.Awards !== 'N/A' && (
              <>
                <dt>Premios</dt>
                <dd>{pelicula.Awards}</dd>
              </>
            )}
          </dl>

          <button
            type="button"
            className={`pelicula-card__btn detalle-fav-btn ${
              esFavorita ? 'pelicula-card__btn--activo' : ''
            }`}
            onClick={handleToggleFavorito}
            disabled={procesandoFav}
          >
            {procesandoFav
              ? 'Guardando...'
              : esFavorita
                ? 'En favoritos'
                : 'Agregar a favoritos'}
          </button>
        </div>
      </article>
    </section>
  );
}

export default DetallePelicula;