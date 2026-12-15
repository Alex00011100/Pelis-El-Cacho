import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient.js';
import { useAuth } from '../../context/authContext.jsx';
import '../../estilos/catalogo.css';
import '../../estilos/opciones.css';

function Opciones() {
  // 1. Tomamos logOut y actualizarNombreUsuario desde useAuth()
  const { usuario, logOut, actualizarNombreUsuario } = useAuth();
  const navigate = useNavigate();
  const { esAdmin } = useAuth();

  const nombreInicial =
    usuario?.user_metadata?.nombre ??
    usuario?.user_metadata?.full_name ??
    '';

  const [nombre, setNombre] = useState(nombreInicial);
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [estadoNombre, setEstadoNombre] = useState(null);

  const [passwordNueva, setPasswordNueva] = useState('');
  const [passwordConfirmar, setPasswordConfirmar] = useState('');
  const [guardandoPassword, setGuardandoPassword] = useState(false);
  const [estadoPassword, setEstadoPassword] = useState(null);

  const [confirmarBaja, setConfirmarBaja] = useState('');
  const [dandoBaja, setDandoBaja] = useState(false);
  const [estadoBaja, setEstadoBaja] = useState(null);

  useEffect(() => {
    let activo = true;
    if (!usuario?.id) return;

    supabase
      .from('perfiles')
      .select('nombre')
      .eq('id', usuario.id)
      .maybeSingle()
      .then(({ data }) => {
        if (activo && data?.nombre) {
          setNombre(data.nombre);
        }
      });

    return () => {
      activo = false;
    };
  }, [usuario?.id, nombreInicial]);

  const handleActualizarNombre = async (e) => {
    e.preventDefault();
    setEstadoNombre(null);

    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setEstadoNombre({
        tipo: 'error',
        texto: 'El nombre debe tener al menos 2 caracteres.'
      });
      return;
    }

    setGuardandoNombre(true);
    try {
      const { error: authError } = await supabase.auth.updateUser({
        data: { nombre: limpio }
      });
      if (authError) throw authError;

      const { error: perfilError } = await supabase
        .from('perfiles')
        .update({ nombre: limpio })
        .eq('id', usuario.id);

      if (perfilError) {
        console.warn('No se pudo actualizar tabla perfiles:', perfilError.message);
      }

      // 2. Actualizamos el usuario en AuthContext y localStorage para que se vea en la navbar al instante
      if (typeof actualizarNombreUsuario === 'function') {
        actualizarNombreUsuario(limpio);
      }

      setEstadoNombre({
        tipo: 'ok',
        texto: 'Nombre actualizado correctamente.'
      });
    } catch (err) {
      setEstadoNombre({
        tipo: 'error',
        texto: err?.message || 'No se pudo actualizar el nombre.'
      });
    } finally {
      setGuardandoNombre(false);
    }
  };

  const handleCambiarPassword = async (e) => {
    e.preventDefault();
    setEstadoPassword(null);

    if (passwordNueva.length < 6) {
      setEstadoPassword({
        tipo: 'error',
        texto: 'La contraseña debe tener al menos 6 caracteres.'
      });
      return;
    }

    if (passwordNueva !== passwordConfirmar) {
      setEstadoPassword({
        tipo: 'error',
        texto: 'Las contraseñas no coinciden.'
      });
      return;
    }

    setGuardandoPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordNueva
      });
      if (error) throw error;

      setPasswordNueva('');
      setPasswordConfirmar('');
      setEstadoPassword({
        tipo: 'ok',
        texto: 'Contraseña actualizada correctamente.'
      });
    } catch (err) {
      setEstadoPassword({
        tipo: 'error',
        texto: err?.message || 'No se pudo cambiar la contraseña.'
      });
    } finally {
      setGuardandoPassword(false);
    }
  };

  const handleDarDeBaja = async (e) => {
  e.preventDefault();
  setEstadoBaja(null);

  if (confirmarBaja.trim().toUpperCase() !== 'ELIMINAR') {
    setEstadoBaja({
      tipo: 'error',
      texto: 'Escribí ELIMINAR en mayúsculas para confirmar la baja.'
    });
    return;
  }

  setDandoBaja(true);
  try {
    const { error: rpcError } = await supabase.rpc('eliminar_mi_cuenta');
    if (rpcError) throw rpcError;

    // La cuenta ya no existe en auth.users: cerramos sesión local y limpiamos estado
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    if (typeof logOut === 'function') {
      await logOut().catch(() => {});
    }

    navigate('/login', { replace: true });
  } catch (err) {
    setEstadoBaja({
      tipo: 'error',
      texto: err?.message || 'No se pudo procesar la baja de la cuenta.'
    });
    setDandoBaja(false);
  }
};

  return (
    <section className="catalogo-page">
      <header className="catalogo-header">
        <div>
          <h1 className="catalogo-titulo">Opciones de cuenta</h1>
          <p className="catalogo-subtitulo">
            Sesión activa: {usuario?.email}
          </p>
        </div>
      </header>

      <div className="opciones-grid">
        {/* 1. Cambiar nombre */}
        <form className="opcion-card" onSubmit={handleActualizarNombre}>
          <h2>Cambiar nombre</h2>
          <label htmlFor="input-nombre">Nombre visible</label>
          <input
            id="input-nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre"
          />
          {estadoNombre && (
            <p className={`opcion-msg opcion-msg--${estadoNombre.tipo}`} role="status">
              {estadoNombre.texto}
            </p>
          )}
          <button type="submit" className="catalogo-buscador__btn" disabled={guardandoNombre}>
            {guardandoNombre ? 'Guardando...' : 'Guardar nombre'}
          </button>
        </form>

        {/* 2. Cambiar contraseña */}
        <form className="opcion-card" onSubmit={handleCambiarPassword}>
          <h2>Cambiar contraseña</h2>
          <label htmlFor="input-pass-nueva">Nueva contraseña</label>
          <input
            id="input-pass-nueva"
            type="password"
            value={passwordNueva}
            onChange={(e) => setPasswordNueva(e.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
          <label htmlFor="input-pass-confirmar">Confirmar contraseña</label>
          <input
            id="input-pass-confirmar"
            type="password"
            value={passwordConfirmar}
            onChange={(e) => setPasswordConfirmar(e.target.value)}
            placeholder="Repetí la contraseña"
          />
          {estadoPassword && (
            <p className={`opcion-msg opcion-msg--${estadoPassword.tipo}`} role="status">
              {estadoPassword.texto}
            </p>
          )}
          <button type="submit" className="catalogo-buscador__btn" disabled={guardandoPassword}>
            {guardandoPassword ? 'Actualizando...' : 'Actualizar contraseña'}
          </button>
        </form>

        {/* 3. Dar de baja la cuenta */}
        <form className="opcion-card opcion-card--peligro" onSubmit={handleDarDeBaja}>
          <h2>Dar de baja la cuenta</h2>
          <p className="opcion-ayuda">
            Esta acción elimina tus datos de perfil y favoritos y cierra tu sesión.
            Para confirmar, escribí <strong>ELIMINAR</strong>.
          </p>
          <input
            type="text"
            value={confirmarBaja}
            onChange={(e) => setConfirmarBaja(e.target.value)}
            placeholder="Escribí ELIMINAR"
          />
          {estadoBaja && (
            <p className={`opcion-msg opcion-msg--${estadoBaja.tipo}`} role="alert">
              {estadoBaja.texto}
            </p>
          )}
          <button type="submit" className="opcion-btn-peligro" disabled={dandoBaja}>
            {dandoBaja ? 'Procesando baja...' : 'Dar de baja cuenta'}
          </button>
        </form>
        {/* 4. Panel de administración (solo admin) */}
        {esAdmin && (
          <div className="opcion-card">
            <h2>Panel de administración</h2>
            <p className="opcion-ayuda">
              Gestioná los usuarios registrados, sus roles y el catálogo de películas.
            </p>
            <div className="opciones-admin-acciones">
              <button
                type="button"
                className="catalogo-buscador__btn"
                onClick={() => navigate('/admin/usuarios')}
              >
                Administrar usuarios
              </button>
              <button
                type="button"
                className="catalogo-buscador__btn"
                onClick={() => navigate('/admin/peliculas')}
              >
                Administrar películas
              </button>
            </div>
          </div>
        )}
        
      </div>
    </section>
  );
}

export default Opciones;