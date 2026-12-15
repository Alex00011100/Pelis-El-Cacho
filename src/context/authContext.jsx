import { useState, useEffect, createContext, useContext, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";

export const AuthContext = createContext();

const traducirErrorAuth = (mensaje = '') => {
  const texto = mensaje.toLowerCase();

  if (texto.includes('invalid login credentials')) {
    return 'Correo electrónico o contraseña incorrectos.';
  }
  if (texto.includes('email not confirmed')) {
    return 'Tenés que confirmar tu correo electrónico antes de iniciar sesión.';
  }
  if (texto.includes('user already registered') || texto.includes('already been registered')) {
    return 'Ya existe una cuenta registrada con ese correo electrónico.';
  }
  if (texto.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (texto.includes('unable to validate email address') || texto.includes('invalid email')) {
    return 'El formato del correo electrónico no es válido.';
  }
  if (texto.includes('rate limit') || texto.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Esperá un momento y volvé a intentarlo.';
  }
  if (texto.includes('network') || texto.includes('fetch')) {
    return 'No se pudo conectar con el servidor. Revisá tu conexión a internet.';
  }

  return 'Ocurrió un error al autenticar. Revisá los datos e intentá de nuevo.';
};

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(() => {
    const usuarioGuardado = localStorage.getItem("usuario");
    if (!usuarioGuardado) return null;
    try {
      return JSON.parse(usuarioGuardado);
    } catch {
      localStorage.removeItem("usuario");
      return null;
    }
  });

  const [cargandoSesion, setCargandoSesion] = useState(true);

  const guardarUsuario = useCallback((datosUsuario) => {
    setUsuario(datosUsuario);
    if (datosUsuario) {
      localStorage.setItem("usuario", JSON.stringify(datosUsuario));
    } else {
      localStorage.removeItem("usuario");
    }
  }, []);

  const expulsarPorDesactivacion = useCallback(async () => {
    sessionStorage.setItem("motivo_salida", "Tu cuenta fue desactivada por un administrador.");
    await supabase.auth.signOut().catch(() => {});
    guardarUsuario(null);
  }, [guardarUsuario]);

  const actualizarNombreUsuario = (nuevoNombre) => {
    const limpio = String(nuevoNombre ?? '').trim();
    if (!limpio) return;

    setUsuario((prev) => {
      if (!prev) return prev;
      const actualizado = {
        ...prev,
        nombre: limpio
      };
      localStorage.setItem("usuario", JSON.stringify(actualizado));
      return actualizado;
    });
  };

  const obtenerPerfil = async (authUser) => {
    const { data, error } = await supabase
      .from("perfiles")
      .select("id, email, nombre, rol, activo")
      .eq("id", authUser.id)
      .single();

    if (error || !data) {
      return {
        id: authUser.id,
        email: authUser.email,
        nombre: authUser.user_metadata?.nombre || authUser.email,
        rol: "normal",
        activo: true
      };
    }

    return data;
  };

  useEffect(() => {
    let montado = true;

    async function sincronizarSesion() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!montado) return;

      if (session?.user) {
        const perfil = await obtenerPerfil(session.user);
        if (!montado) return;

        if (perfil.activo === false) {
          await expulsarPorDesactivacion();
        } else {
          guardarUsuario(perfil);
        }
      } else if (montado) {
        guardarUsuario(null);
      }

      if (montado) setCargandoSesion(false);
    }

    sincronizarSesion();

    return () => {
      montado = false;
    };
  }, [expulsarPorDesactivacion, guardarUsuario]);

  useEffect(() => {
    if (!usuario?.id) return;

    const canal = supabase
      .channel(`perfil-estado-${usuario.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'perfiles',
          filter: `id=eq.${usuario.id}`
        },
        async (payload) => {
          const nuevoPerfil = payload.new;
          if (nuevoPerfil?.activo === false) {
            await expulsarPorDesactivacion();
            return;
          }

          setUsuario((prev) => {
            if (!prev) return prev;
            const actualizado = { ...prev, ...nuevoPerfil };
            localStorage.setItem("usuario", JSON.stringify(actualizado));
            return actualizado;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [usuario?.id, expulsarPorDesactivacion]);
  
  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error) {
      throw new Error(traducirErrorAuth(error.message));
    }

    const perfil = await obtenerPerfil(data.user);
    if (perfil.activo === false) {
      await supabase.auth.signOut();
      guardarUsuario(null);
      throw new Error("Usuario desactivado");
    }

    guardarUsuario(perfil);
    return perfil;
  };

  const registro = async (nombre, email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { nombre: nombre.trim() }
      }
    });

    if (error) {
      throw new Error(traducirErrorAuth(error.message));
    }

    // validación para correos que ya están registrados pero no confirmados
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new Error('Ya existe una cuenta registrada con ese correo electrónico.');
    }

    if (data.user && data.session) {
      const perfil = await obtenerPerfil(data.user);
      guardarUsuario(perfil);
      return perfil;
    }

    return null;
  };

  const logOut = async () => {
    await supabase.auth.signOut();
    guardarUsuario(null);
  };

  const esAdmin = usuario?.rol === "admin";

  return (
    <AuthContext.Provider
      value={{
        usuario,
        esAdmin,
        cargandoSesion,
        login,
        registro,
        logOut,
        actualizarNombreUsuario
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthProvider;