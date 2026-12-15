import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function Tarjeta({ pelicula, esFavorita, procesando, onToggleFavorito }) {
  const [errorImagen, setErrorImagen] = useState(false);

  const titulo = pelicula.Title ?? pelicula.titulo ?? 'Sin título';
  const anio = pelicula.Year ?? pelicula.anio ?? 'Sin año';
  const poster =
    pelicula.Poster && pelicula.Poster !== 'N/A'
      ? pelicula.Poster
      : pelicula.poster_url || '';

  const rawId = pelicula.imdbID ?? pelicula.imdb_id ?? pelicula.id;
  const imdbId =
    typeof rawId === 'string' && rawId.startsWith('tt')
      ? rawId
      : rawId
        ? `tt${String(rawId).padStart(7, '0')}`
        : '';

  useEffect(() => {
    setErrorImagen(false);
  }, [poster, rawId]);

  const tienePoster = Boolean(poster && !errorImagen);

  return (
    <article className="pelicula-card">
      <Link to={`/pelicula/${imdbId}`} className="pelicula-card__link">
        <div className="pelicula-card__poster-wrap">
          {tienePoster ? (
            <img
              src={poster}
              alt={`Póster de ${titulo}`}
              className="pelicula-card__poster"
              loading="lazy"
              onError={() => setErrorImagen(true)}
            />
          ) : (
            <div className="pelicula-card__sin-poster">Sin póster</div>
          )}
        </div>

        <div className="pelicula-card__info">
          <h2 className="pelicula-card__titulo" title={titulo}>
            {titulo}
          </h2>
          <p className="pelicula-card__anio">{anio}</p>
        </div>
      </Link>

      <div className="pelicula-card__body">
        <button
          type="button"
          className={`pelicula-card__btn ${
            esFavorita ? 'pelicula-card__btn--activo' : ''
          }`}
          onClick={() => onToggleFavorito(pelicula)}
          disabled={procesando}
        >
          {procesando
            ? 'Guardando...'
            : esFavorita
              ? 'En favoritos'
              : 'Agregar a favoritos'}
        </button>
      </div>
    </article>
  );
}

export default Tarjeta;