import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  obtenerUsuariosAdmin,
  actualizarRolUsuario,
  actualizarEstadoUsuario
} from '../../logica/usuariosLogica.js';
import { useAuth } from '../../../context/authContext.jsx';
import '../../../estilos/catalogo.css';
import '../../../estilos/adminUsuarios.css';

function AdminUsuarios() {
  const navigate = useNavigate();
  const { usuario: usuarioActual } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [actualizandoId, setActualizandoId] = useState(null);

  const cargarUsuarios = async () => {
    setCargando(true);
    setErrorMsg('');

    try {
      const data = await obtenerUsuariosAdmin();
      setUsuarios(data);
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
      setErrorMsg(err?.message || 'No se pudo cargar la lista de usuarios.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const usuariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return usuarios;

    return usuarios.filter((u) => {
      const nombre = (u.nombre || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const rol = (u.rol || '').toLowerCase();
      return nombre.includes(q) || email.includes(q) || rol.includes(q);
    });
  }, [usuarios, busqueda]);

  const handleCambiarRol = async (fila, nuevoRol) => {
    if (fila.rol === nuevoRol) return;

    if (fila.id === usuarioActual?.id && nuevoRol !== 'admin') {
      setMensajeEstado('No podés quitarte tu propio rol de administrador.');
      return;
    }

    setMensajeEstado('');
    setActualizandoId(fila.id);

    try {
      const actualizada = await actualizarRolUsuario(fila.id, nuevoRol);

      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === fila.id ? { ...u, ...(actualizada || { rol: nuevoRol }) } : u
        )
      );
      setMensajeEstado(`Rol de ${fila.nombre || fila.email} actualizado a "${nuevoRol}".`);
    } catch (err) {
      console.error('Error al cambiar rol:', err);
      setMensajeEstado(err?.message || 'No se pudo actualizar el rol.');
    } finally {
      setActualizandoId(null);
    }
  };

  const handleAlternarActivo = async (fila) => {
    if (fila.id === usuarioActual?.id) {
      setMensajeEstado('No podés desactivar tu propia cuenta desde el panel.');
      return;
    }

    const siguienteEstado = fila.activo === false ? true : false;
    setMensajeEstado('');
    setActualizandoId(fila.id);

    try {
      const actualizada = await actualizarEstadoUsuario(fila.id, siguienteEstado);

      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === fila.id ? { ...u, ...(actualizada || { activo: siguienteEstado }) } : u
        )
      );
      setMensajeEstado(
        `Usuario ${fila.nombre || fila.email} ${
          siguienteEstado ? 'activado' : 'desactivado'
        }.`
      );
    } catch (err) {
      console.error('Error al cambiar estado:', err);
      setMensajeEstado(err?.message || 'No se pudo cambiar el estado del usuario.');
    } finally {
      setActualizandoId(null);
    }
  };

  return (
    <section className="catalogo-page">
      <header className="catalogo-header">
        <div>
          <h1 className="catalogo-titulo">Usuarios registrados</h1>
          <p className="catalogo-subtitulo">
            Administrá roles y estado de cuentas en el sistema.
          </p>
        </div>

        <div className="catalogo-controles">
          <input
            type="search"
            className="catalogo-buscador__input"
            placeholder="Filtrar por nombre, correo o rol..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Filtrar usuarios"
          />
          <button
            type="button"
            className="catalogo-buscador__btn"
            onClick={cargarUsuarios}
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

      {cargando && <div className="catalogo-estado">Cargando usuarios...</div>}

      {!cargando && errorMsg && (
        <div className="catalogo-estado catalogo-estado--error" role="alert">
          {errorMsg}
        </div>
      )}

      <div className="admin-tabla-barra">
        <button
          type="button"
          className="admin-btn-volver"
          onClick={() => navigate(-1)}
        >
          ← Volver
        </button>
      </div>

      {!cargando && !errorMsg && (
        <div className="admin-tabla-wrap">
          <table className="admin-tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Alta</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="6" className="admin-tabla__vacia">
                    No hay usuarios que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                usuariosFiltrados.map((fila) => {
                  const estaActivo = fila.activo !== false;
                  const ocupada = actualizandoId === fila.id;
                  const esMiCuenta = fila.id === usuarioActual?.id;

                  return (
                    <tr key={fila.id}>
                      <td>
                        {fila.nombre || 'Sin nombre'}{' '}
                        {esMiCuenta && <span className="admin-badge-vos">Vos</span>}
                      </td>
                      <td>{fila.email}</td>
                      <td>
                        <select
                          className="catalogo-orden admin-select-rol"
                          value={fila.rol || 'normal'}
                          disabled={ocupada || esMiCuenta}
                          onChange={(e) => handleCambiarRol(fila, e.target.value)}
                          aria-label={`Rol de ${fila.email}`}
                        >
                          <option value="normal">normal</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <span
                          className={`admin-estado ${
                            estaActivo ? 'admin-estado--activo' : 'admin-estado--inactivo'
                          }`}
                        >
                          {estaActivo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        {fila.created_at
                          ? new Date(fila.created_at).toLocaleDateString('es-AR')
                          : '—'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-btn-accion"
                          disabled={ocupada || esMiCuenta}
                          onClick={() => handleAlternarActivo(fila)}
                        >
                          {ocupada
                            ? 'Guardando...'
                            : estaActivo
                              ? 'Desactivar'
                              : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminUsuarios;