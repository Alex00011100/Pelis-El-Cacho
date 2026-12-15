import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  obtenerPeliculasAdmin,
  guardarEdicionPelicula
} from '../../logica/adminPeliculasLogica.js';
import '../../../estilos/catalogo.css';
import '../../../estilos/adminUsuarios.css';
import '../../../estilos/adminPeliculas.css';

function AdminPeliculas() {
  const navigate = useNavigate();
  const inputArchivoRef = useRef(null);

  const [peliculas, setPeliculas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [mensajeEstado, setMensajeEstado] = useState('');

  // Estado del modal de edición
  const [peliculaEditando, setPeliculaEditando] = useState(null);
  const [formValores, setFormValores] = useState({
    imdb_id: '',
    titulo: '',
    anio: '',
    genero: '',
    director: '',
    reparto: '',
    pais: '',
    idioma: '',
    premios: '',
    poster_url: '',
    sinopsis: ''
  });
  const [archivoImagen, setArchivoImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState('');

  const cargarPeliculas = async () => {
    setCargando(true);
    setErrorMsg('');

    try {
      const data = await obtenerPeliculasAdmin();
      setPeliculas(data);
    } catch (err) {
      console.error('Error al cargar películas:', err);
      setErrorMsg(err?.message || 'No se pudo cargar el catálogo de películas.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPeliculas();
  }, []);

  useEffect(() => {
    return () => {
      if (vistaPrevia?.startsWith('blob:')) {
        URL.revokeObjectURL(vistaPrevia);
      }
    };
  }, [vistaPrevia]);

  const peliculasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return peliculas;

    return peliculas.filter((p) => {
      const titulo = String(p.titulo ?? '').toLowerCase();
      const anio = String(p.anio ?? '').toLowerCase();
      const genero = String(p.genero ?? '').toLowerCase();
      const director = String(p.director ?? '').toLowerCase();
      const reparto = String(p.reparto ?? '').toLowerCase();
      const pais = String(p.pais ?? '').toLowerCase();
      const idioma = String(p.idioma ?? '').toLowerCase();
      const premios = String(p.premios ?? '').toLowerCase();
      const imdbId = String(p.imdb_id ?? '').toLowerCase();
      return (
        titulo.includes(q) ||
        anio.includes(q) ||
        genero.includes(q) ||
        director.includes(q) ||
        reparto.includes(q) ||
        pais.includes(q) ||
        idioma.includes(q) ||
        premios.includes(q) ||
        imdbId.includes(q)
      );
    });
  }, [peliculas, busqueda]);

  const limpiarArchivoSeleccionado = () => {
    if (vistaPrevia?.startsWith('blob:')) {
      URL.revokeObjectURL(vistaPrevia);
    }
    setArchivoImagen(null);
    setVistaPrevia('');
    if (inputArchivoRef.current) {
      inputArchivoRef.current.value = '';
    }
  };

  const abrirModalEditar = (pelicula) => {
    limpiarArchivoSeleccionado();

    setPeliculaEditando(pelicula);
    setFormValores({
      imdb_id:
        pelicula.imdb_id === null || pelicula.imdb_id === undefined
          ? ''
          : String(pelicula.imdb_id),
      titulo: pelicula.titulo ?? '',
      anio: pelicula.anio ?? '',
      genero: pelicula.genero ?? '',
      director: pelicula.director ?? '',
      reparto: pelicula.reparto ?? '',
      pais: pelicula.pais ?? '',
      idioma: pelicula.idioma ?? '',
      premios: pelicula.premios ?? '',
      poster_url: pelicula.poster_url ?? '',
      sinopsis: pelicula.sinopsis ?? ''
    });
    setErrorModal('');
  };

  const cerrarModal = () => {
    if (guardando) return;
    limpiarArchivoSeleccionado();
    setPeliculaEditando(null);
    setErrorModal('');
  };

  const handleCambioCampo = (campo, valor) => {
    setFormValores((prev) => ({
      ...prev,
      [campo]: valor
    }));
  };

  const handleSeleccionArchivo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorModal('Seleccioná una imagen válida (JPG, PNG o WEBP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorModal('La imagen supera los 15 MB. Usá un archivo más liviano.');
      return;
    }

    if (vistaPrevia?.startsWith('blob:')) {
      URL.revokeObjectURL(vistaPrevia);
    }

    setErrorModal('');
    setArchivoImagen(file);
    setVistaPrevia(URL.createObjectURL(file));
  };

  const handleGuardarCambios = async (e) => {
    e.preventDefault();
    if (!peliculaEditando) return;

    setGuardando(true);
    setErrorModal('');
    setMensajeEstado('');

    try {
      const actualizada = await guardarEdicionPelicula(
        peliculaEditando.id,
        formValores,
        archivoImagen
      );

      setPeliculas((prev) =>
        prev.map((item) =>
          item.id === peliculaEditando.id ? (actualizada || { ...item, ...formValores }) : item
        )
      );
      setMensajeEstado(
        `Película "${actualizada?.titulo || formValores.titulo.trim()}" actualizada correctamente.`
      );
      cerrarModal();
    } catch (err) {
      console.error('Error al guardar película:', err);
      setErrorModal(err?.message || 'No se pudieron guardar los cambios.');
    } finally {
      setGuardando(false);
    }
  };

  const hayArchivoNuevo = Boolean(archivoImagen);
  const previewActiva = vistaPrevia || formValores.poster_url.trim();

  return (
    <section className="catalogo-page">
      <header className="catalogo-header">
        <div>
          <h1 className="catalogo-titulo">Administración de películas</h1>
          <p className="catalogo-subtitulo">
            Editá los datos y la portada de las películas del catálogo.
          </p>
        </div>

        <div className="catalogo-controles">
          <input
            type="search"
            className="catalogo-buscador__input"
            placeholder="Buscar por título, año, género o director..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar película"
          />
          <button
            type="button"
            className="catalogo-buscador__btn"
            onClick={cargarPeliculas}
            disabled={cargando}
          >
            Actualizar
          </button>
        </div>
      </header>

      {mensajeEstado && (
        <div className="catalogo-aviso" role="status">
          <span>{mensajeEstado}</span>
        </div>
      )}

      {cargando && <div className="catalogo-estado">Cargando películas...</div>}

      {!cargando && errorMsg && (
        <div className="catalogo-estado catalogo-estado--error" role="alert">
          {errorMsg}
        </div>
      )}

      {!cargando && !errorMsg && (
        <>
          <div className="admin-tabla-barra">
            <button
              type="button"
              className="admin-btn-volver"
              onClick={() =>
                window.history.length > 1 ? navigate(-1) : navigate('/opciones')
              }
            >
              ← Volver
            </button>
          </div>

          <div className="admin-tabla-wrap">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th>Póster</th>
                  <th>Título</th>
                  <th>Año</th>
                  <th>Género</th>
                  <th>Director</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {peliculasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="admin-tabla__vacia">
                      No hay películas que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  peliculasFiltradas.map((pelicula) => (
                    <tr key={pelicula.id}>
                      <td>
                        {pelicula.poster_url ? (
                          <img
                            src={pelicula.poster_url}
                            alt={pelicula.titulo || 'Póster'}
                            className="admin-pelicula-thumb"
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{pelicula.titulo || 'Sin título'}</td>
                      <td>{pelicula.anio || '—'}</td>
                      <td>{pelicula.genero || '—'}</td>
                      <td>{pelicula.director || '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-btn-accion"
                          onClick={() => abrirModalEditar(pelicula)}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de edición */}
      {peliculaEditando && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-pelicula"
          onClick={cerrarModal}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="titulo-modal-pelicula">Editar película</h2>
              <button
                type="button"
                className="modal-cerrar"
                onClick={cerrarModal}
                disabled={guardando}
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            <form className="modal-form" onSubmit={handleGuardarCambios}>
              <div className="modal-campo">
                <label htmlFor="campo-imdb-id">IMDb ID (solo lectura)</label>
                <input
                  id="campo-imdb-id"
                  type="text"
                  value={formValores.imdb_id || '—'}
                  disabled
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-titulo">Título</label>
                <input
                  id="campo-titulo"
                  type="text"
                  value={formValores.titulo}
                  onChange={(e) => handleCambioCampo('titulo', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-anio">Año</label>
                <input
                  id="campo-anio"
                  type="text"
                  value={formValores.anio}
                  onChange={(e) => handleCambioCampo('anio', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-genero">Género</label>
                <input
                  id="campo-genero"
                  type="text"
                  value={formValores.genero}
                  onChange={(e) => handleCambioCampo('genero', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-director">Director</label>
                <input
                  id="campo-director"
                  type="text"
                  value={formValores.director}
                  onChange={(e) => handleCambioCampo('director', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-reparto">Reparto</label>
                <input
                  id="campo-reparto"
                  type="text"
                  value={formValores.reparto}
                  onChange={(e) => handleCambioCampo('reparto', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-pais">País</label>
                <input
                  id="campo-pais"
                  type="text"
                  value={formValores.pais}
                  onChange={(e) => handleCambioCampo('pais', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-idioma">Idioma</label>
                <input
                  id="campo-idioma"
                  type="text"
                  value={formValores.idioma}
                  onChange={(e) => handleCambioCampo('idioma', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-premios">Premios</label>
                <input
                  id="campo-premios"
                  type="text"
                  value={formValores.premios}
                  onChange={(e) => handleCambioCampo('premios', e.target.value)}
                />
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-poster-url">
                  URL del póster (`poster_url`)
                  {hayArchivoNuevo ? ' — se reemplazará por el archivo subido' : ''}
                </label>
                <input
                  id="campo-poster-url"
                  type="text"
                  value={formValores.poster_url}
                  onChange={(e) => handleCambioCampo('poster_url', e.target.value)}
                  disabled={hayArchivoNuevo}
                />
              </div>

              <div className="modal-campo modal-campo--imagen">
                <label htmlFor="input-poster-pelicula">Subir imagen de póster</label>
                <p className="modal-ayuda-tamano">
                  Tamaño recomendado: <strong>500 × 750 px</strong> (relación vertical{' '}
                  <strong>2:3</strong>, similar a los pósters de IMDb/TMDb), en JPG,
                  PNG o WEBP y menor a 15 MB. Si subís una imagen, tiene prioridad sobre
                  la URL manual.
                </p>
                <input
                  ref={inputArchivoRef}
                  id="input-poster-pelicula"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleSeleccionArchivo}
                />
                {hayArchivoNuevo && (
                  <div>
                    <button
                      type="button"
                      className="admin-btn-accion"
                      onClick={limpiarArchivoSeleccionado}
                      disabled={guardando}
                    >
                      Quitar archivo (usar URL)
                    </button>
                  </div>
                )}
                {previewActiva && (
                  <div className="modal-preview-wrap">
                    <img
                      src={previewActiva}
                      alt="Vista previa del póster"
                      className="modal-preview-img"
                    />
                  </div>
                )}
              </div>

              <div className="modal-campo">
                <label htmlFor="campo-sinopsis">Sinopsis</label>
                <textarea
                  id="campo-sinopsis"
                  rows={4}
                  value={formValores.sinopsis}
                  onChange={(e) => handleCambioCampo('sinopsis', e.target.value)}
                />
              </div>

              {errorModal && (
                <p className="opcion-msg opcion-msg--error" role="alert">
                  {errorModal}
                </p>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="admin-btn-accion"
                  onClick={cerrarModal}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="catalogo-buscador__btn"
                  disabled={guardando}
                >
                  {guardando ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminPeliculas;