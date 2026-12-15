import { supabase } from '../../lib/supabaseClient';

export async function obtenerUsuariosAdmin() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, email, nombre, rol, activo, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'No se pudieron cargar los usuarios.');
  }

  return Array.isArray(data) ? data : [];
}

export async function actualizarRolUsuario(usuarioId, nuevoRol) {
  const { data, error } = await supabase
    .from('perfiles')
    .update({ rol: nuevoRol })
    .eq('id', usuarioId)
    .select('id, email, nombre, rol, activo, created_at')
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudo actualizar el rol del usuario.');
  }

  return data;
}

export async function actualizarEstadoUsuario(usuarioId, activo) {
  const { data, error } = await supabase
    .from('perfiles')
    .update({ activo })
    .eq('id', usuarioId)
    .select('id, email, nombre, rol, activo, created_at')
    .single();

  if (error) {
    throw new Error(
      error.message ||
        (activo ? 'No se pudo activar la cuenta.' : 'No se pudo desactivar la cuenta.')
    );
  }

  return data;
}