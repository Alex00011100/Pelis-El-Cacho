import { supabase } from '.../lib/supabaseCliente';

export async function listarPeliculasDb() {
  const { data, error } = await supabase
    .from('peliculas')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message || 'Error al obtener las películas');
  return data || [];
}

export async function crearPeliculaDb(pelicula, usuarioId = null) {
  const { data, error } = await supabase
    .from('peliculas')
    .insert([
      {
        imdb_id: pelicula.imdbId || null,
        titulo: pelicula.titulo.trim(),
        anio: String(pelicula.anio).trim(),
        genero: pelicula.genero.trim(),
        director: pelicula.director?.trim() || null,
        poster_url: pelicula.posterUrl?.trim() || null,
        sinopsis: pelicula.sinopsis?.trim() || null,
        creado_por: usuarioId
      }
    ])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Esa película ya fue importada al catálogo.');
    }
    throw new Error(error.message || 'No se pudo guardar la película');
  }

  return data;
}

export async function editarPeliculaDb(id, cambios) {
  const { data, error } = await supabase
    .from('peliculas')
    .update({
      titulo: cambios.titulo.trim(),
      anio: String(cambios.anio).trim(),
      genero: cambios.genero.trim(),
      director: cambios.director?.trim() || null,
      poster_url: cambios.poster_url?.trim() || null,
      sinopsis: cambios.sinopsis?.trim() || null
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message || 'No se pudo actualizar la película');
  return data;
}

export async function eliminarPeliculaDb(id) {
  const { error } = await supabase
    .from('peliculas')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message || 'No se pudo eliminar la película');
}