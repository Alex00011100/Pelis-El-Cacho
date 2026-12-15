import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import { useFavoritosContext } from '../../context/favoritosContext.jsx';
import {
  BUSQUEDA_INICIAL,
  buscarPeliculas,
  extraerImdbIdNumerico
} from '../logica/peliculasLogica.js';
import Lista from '../render/lista.jsx';
import '../../estilos/catalogo.css';

function Catalogo() {
  const { usuario } = useAuth();
  const { favoritos, alternarFavorito } = useFavoritosContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const consultaUrl = searchParams.get('q') ?? BUSQUEDA_INICIAL;

  const [termino, setTermino] = useState(consultaUrl);
  const [busquedaActiva, setBusquedaActiva] = useState(consultaUrl);
  const [orden, setOrden] = useState('titulo-asc');
  const [peliculas, setPeliculas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [mensajeAccion, setMensajeAccion] = useState('');
  const [procesandoKey, setProcesandoKey] = useState(null);

  useEffect(() => {
    const qActual = searchParams.get('q') ?? BUSQUEDA_INICIAL;
    setTermino(qActual);
    setBusquedaActiva(qActual);
  }, [searchParams]);

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      setCargando(true);
      setErrorMsg('');

      try {
        const resultado = await buscarPeliculas(busquedaActiva);
        if (!cancelado) {
          setPeliculas(resultado.peliculas);
        }
      } catch (err) {
        if (!cancelado) {
          setPeliculas([]);
          setErrorMsg(err?.message || 'Error al consultar el catálogo de películas.');
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => {
      cancelado = true;
    };
  }, [busquedaActiva]);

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

  const handleBuscar = (e) => {
    e.preventDefault();
    setMensajeAccion('');
    const limpio = termino.trim();
    const siguienteBusqueda = limpio || BUSQUEDA_INICIAL;

    setBusquedaActiva(siguienteBusqueda);
    if (siguienteBusqueda) {
      setSearchParams({ q: siguienteBusqueda });
    } else {
      setSearchParams({});
    }
  };

  const handleToggleFavorito = async (pelicula) => {
    setMensajeAccion('');
    const key = pelicula.imdbID ?? pelicula.imdb_id ?? pelicula.id;
    setProcesandoKey(key);

    try {
      await alternarFavorito(pelicula);
    } catch (err) {
      console.error('Error al alternar favorito:', err);
      setMensajeAccion(
        usuario
          ? 'No se pudo actualizar tu lista. Revisá permisos o intentá de nuevo.'
          : 'No se pudo actualizar tu lista local en el navegador.'
      );
    } finally {
      setProcesandoKey(null);
    }
  };

  return (
    <section className="catalogo-page">
      <header className="catalogo-header">
        <div>
          <h1 className="catalogo-titulo">Catálogo de películas</h1>
          <p className="catalogo-subtitulo">
            Buscá títulos en el catálogo y guardá tus favoritas en tu lista personal.
          </p>
        </div>

        <div className="catalogo-controles">
          <form className="catalogo-buscador" onSubmit={handleBuscar}>
            <input
              type="search"
              className="catalogo-buscador__input"
              placeholder="Buscar película por título..."
              value={termino}
              onChange={(e) => setTermino(e.target.value)}
              aria-label="Buscar película por título"
            />
            <button type="submit" className="catalogo-buscador__btn">
              Buscar
            </button>
          </form>

          <select
            className="catalogo-orden"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            aria-label="Ordenar películas"
          >
            <option value="titulo-asc">Título (A - Z)</option>
            <option value="titulo-desc">Título (Z - A)</option>
            <option value="anio-desc">Año (más recientes)</option>
            <option value="anio-asc">Año (más antiguos)</option>
          </select>
        </div>
      </header>

      {mensajeAccion && (
        <div className="catalogo-aviso" role="status">
          <span>{mensajeAccion}</span>
        </div>
      )}

      {cargando && <div className="catalogo-estado">Cargando películas...</div>}

      {!cargando && errorMsg && (
        <div className="catalogo-estado catalogo-estado--error" role="alert">
          {errorMsg}
        </div>
      )}

      {!cargando && !errorMsg && peliculas.length > 0 && (
        <Lista
          peliculas={peliculas}
          favoritos={favoritos}
          favoritosIds={favoritosIds}
          procesandoKey={procesandoKey}
          onToggleFavorito={handleToggleFavorito}
          orden={orden}
          resetKey={busquedaActiva}
        />
      )}
    </section>
  );
}

export default Catalogo;