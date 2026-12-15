import { supabase } from '../../lib/supabaseClient';

const COLUMNAS_ADMIN_PELICULA =
  'id, imdb_id, titulo, anio, genero, director, reparto, pais, idioma, premios, poster_url, sinopsis, creado_por, created_at';

export async function obtenerPeliculasAdmin() {
  const { data, error } = await supabase
    .from('peliculas')
    .select(COLUMNAS_ADMIN_PELICULA)
    .order('id', { ascending: true });

  if (error) {
    throw new Error(error.message || 'No se pudieron cargar las películas.');
  }

  return Array.isArray(data) ? data : [];
}

export async function subirPosterPelicula(peliculaId, archivoImagen) {
  const ext = (archivoImagen.name.split('.').pop() || 'jpg').toLowerCase();
  const rutaArchivo = `pelicula-${peliculaId}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('posters')
    .upload(rutaArchivo, archivoImagen, {
      cacheControl: '3600',
      upsert: true
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'No se pudo subir la imagen del póster.');
  }

  const { data: urlData } = supabase.storage
    .from('posters')
    .getPublicUrl(rutaArchivo);

  if (!urlData?.publicUrl) {
    throw new Error('No se pudo obtener la URL pública del póster.');
  }

  return urlData.publicUrl;
}

export async function guardarEdicionPelicula(peliculaId, datosFormulario, archivoImagen) {
  const tituloLimpio = String(datosFormulario.titulo ?? '').trim();
  if (!tituloLimpio) {
    throw new Error('El título es obligatorio.');
  }

  let posterFinal = String(datosFormulario.poster_url ?? '').trim() || null;

  if (archivoImagen) {
    posterFinal = await subirPosterPelicula(peliculaId, archivoImagen);
  }

  const payload = {
    titulo: tituloLimpio,
    anio: String(datosFormulario.anio ?? '').trim() || null,
    genero: String(datosFormulario.genero ?? '').trim() || null,
    director: String(datosFormulario.director ?? '').trim() || null,
    reparto: String(datosFormulario.reparto ?? '').trim() || null,
    pais: String(datosFormulario.pais ?? '').trim() || null,
    idioma: String(datosFormulario.idioma ?? '').trim() || null,
    premios: String(datosFormulario.premios ?? '').trim() || null,
    poster_url: posterFinal,
    sinopsis: String(datosFormulario.sinopsis ?? '').trim() || null
  };

  const { data, error } = await supabase
    .from('peliculas')
    .update(payload)
    .eq('id', peliculaId)
    .select(COLUMNAS_ADMIN_PELICULA)
    .single();

  if (error) {
    throw new Error(error.message || 'No se pudieron guardar los cambios de la película.');
  }

  return data;
}