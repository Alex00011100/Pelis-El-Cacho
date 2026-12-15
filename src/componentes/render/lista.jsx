import { useEffect, useMemo, useState } from 'react';
import Tarjeta from './tarjeta.jsx';
import { extraerImdbIdNumerico } from '../logica/peliculasLogica.js';

const PELICULAS_POR_PAGINA = 15;

function ordenarPeliculas(peliculas, orden = 'titulo-asc') {
  const copia = [...peliculas];

  switch (orden) {
    case 'titulo-desc':
      return copia.sort((a, b) =>
        String(b.Title ?? b.titulo ?? '').localeCompare(
          String(a.Title ?? a.titulo ?? ''),
          'es'
        )
      );
    case 'anio-desc':
      return copia.sort(
        (a, b) =>
          (parseInt(b.Year ?? b.anio, 10) || 0) -
          (parseInt(a.Year ?? a.anio, 10) || 0)
      );
    case 'anio-asc':
      return copia.sort(
        (a, b) =>
          (parseInt(a.Year ?? a.anio, 10) || 0) -
          (parseInt(b.Year ?? b.anio, 10) || 0)
      );
    case 'titulo-asc':
    default:
      return copia.sort((a, b) =>
        String(a.Title ?? a.titulo ?? '').localeCompare(
          String(b.Title ?? b.titulo ?? ''),
          'es'
        )
      );
  }
}

function esPeliculaFavorita(pelicula, favoritos = [], favoritosIds = new Set()) {
  const idDb = Number(pelicula?.idDb ?? pelicula?.id);
  const imdbNum = extraerImdbIdNumerico(
    pelicula?.imdbIdNum ?? pelicula?.imdbID ?? pelicula?.imdb_id
  );
  const imdbStr = String(pelicula?.imdbID ?? pelicula?.imdb_id ?? '').trim();

  if (idDb && favoritosIds.has(idDb)) return true;
  if (imdbNum && favoritosIds.has(imdbNum)) return true;
  if (imdbStr && favoritosIds.has(imdbStr)) return true;

  return favoritos.some((fav) => {
    const favId = Number(fav?.id ?? fav?.idDb);
    const favImdbNum = extraerImdbIdNumerico(
      fav?.imdbIdNum ?? fav?.imdb_id ?? fav?.imdbID
    );
    const favImdbStr = String(fav?.imdbID ?? fav?.imdb_id ?? '').trim();

    if (idDb && favId && idDb === favId) return true;
    if (imdbNum && favImdbNum && imdbNum === favImdbNum) return true;
    if (imdbStr && favImdbStr && imdbStr === favImdbStr) return true;
    return false;
  });
}

function Lista({
  peliculas,
  favoritos = [],
  favoritosIds = new Set(),
  procesandoKey,
  onToggleFavorito,
  orden = 'titulo-asc',
  resetKey = ''
}) {
  const [paginaActual, setPaginaActual] = useState(1);

  const peliculasOrdenadas = useMemo(
    () => ordenarPeliculas(peliculas, orden),
    [peliculas, orden]
  );

  const totalPaginas = Math.max(
    1,
    Math.ceil(peliculasOrdenadas.length / PELICULAS_POR_PAGINA)
  );

  useEffect(() => {
    setPaginaActual(1);
  }, [orden, resetKey]);

  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  const peliculasPagina = useMemo(() => {
    const inicio = (paginaActual - 1) * PELICULAS_POR_PAGINA;
    return peliculasOrdenadas.slice(inicio, inicio + PELICULAS_POR_PAGINA);
  }, [peliculasOrdenadas, paginaActual]);

  const irAPagina = (nuevaPagina) => {
    const clamped = Math.min(Math.max(1, nuevaPagina), totalPaginas);
    setPaginaActual(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const paginas = Array.from({ length: totalPaginas }, (_, idx) => idx + 1);

  return (
    <>
      <div className="catalogo-grid">
        {peliculasPagina.map((pelicula) => {
          const keyPelicula = pelicula.imdbID ?? pelicula.imdb_id ?? pelicula.id;
          const esFavorita = esPeliculaFavorita(pelicula, favoritos, favoritosIds);

          return (
            <Tarjeta
              key={keyPelicula}
              pelicula={pelicula}
              esFavorita={esFavorita}
              procesando={procesandoKey === keyPelicula}
              onToggleFavorito={onToggleFavorito}
            />
          );
        })}
      </div>

      {totalPaginas > 1 && (
        <nav
          className="catalogo-paginacion"
          aria-label="Paginación de resultados"
        >
          <button
            type="button"
            className="catalogo-paginacion__btn"
            onClick={() => irAPagina(paginaActual - 1)}
            disabled={paginaActual === 1}
            aria-label="Página anterior"
          >
            ←
          </button>

          <div className="catalogo-paginacion__numeros">
            {paginas.map((num) => (
              <button
                key={num}
                type="button"
                className={`catalogo-paginacion__num${
                  num === paginaActual ? ' is-activa' : ''
                }`}
                onClick={() => irAPagina(num)}
                aria-current={num === paginaActual ? 'page' : undefined}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="catalogo-paginacion__btn"
            onClick={() => irAPagina(paginaActual + 1)}
            disabled={paginaActual === totalPaginas}
            aria-label="Página siguiente"
          >
            →
          </button>
        </nav>
      )}
    </>
  );
}

export default Lista;