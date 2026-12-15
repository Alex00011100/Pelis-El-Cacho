const OMDB_BASE_URL = 'https://www.omdbapi.com/';

function obtenerApiKey() {
  const apiKey = import.meta.env.VITE_OMDB_API_KEY;
  if (!apiKey) {
    throw new Error('Falta configurar VITE_OMDB_API_KEY en el archivo .env');
  }
  return apiKey;
}

export async function buscarPeliculasOmdb(termino) {
  const consulta = termino.trim();
  if (!consulta) return [];

  const apiKey = obtenerApiKey();
  const url = `${OMDB_BASE_URL}?apikey=${encodeURIComponent(apiKey)}&s=${encodeURIComponent(consulta)}&type=movie`;

  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error(`Error al consultar OMDb (HTTP ${respuesta.status})`);
  }

  const data = await respuesta.json();

  if (data.Response === 'False') {
    if (data.Error === 'Movie not found!') {
      return [];
    }
    throw new Error(data.Error || 'OMDb devolvió un error');
  }

  return (data.Search || []).map((item) => ({
    imdbId: item.imdbID,
    titulo: item.Title,
    anio: item.Year,
    posterUrl: item.Poster && item.Poster !== 'N/A' ? item.Poster : ''
  }));
}

export async function obtenerDetallePeliculaOmdb(imdbId) {
  const apiKey = obtenerApiKey();
  const url = `${OMDB_BASE_URL}?apikey=${encodeURIComponent(apiKey)}&i=${encodeURIComponent(imdbId)}&plot=full`;

  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error(`Error al obtener detalle en OMDb (HTTP ${respuesta.status})`);
  }

  const data = await respuesta.json();
  if (data.Response === 'False') {
    throw new Error(data.Error || 'No se pudo obtener el detalle de la película');
  }

  return {
    imdbId: data.imdbID,
    titulo: data.Title,
    anio: data.Year,
    genero: data.Genre && data.Genre !== 'N/A' ? data.Genre : 'Sin género',
    director: data.Director && data.Director !== 'N/A' ? data.Director : 'No especificado',
    duracion: data.Runtime && data.Runtime !== 'N/A' ? data.Runtime : 'No especificada',
    posterUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : '',
    sinopsis: data.Plot && data.Plot !== 'N/A' ? data.Plot : 'Sin sinopsis disponible',
    puntajeImdb: data.imdbRating && data.imdbRating !== 'N/A' ? data.imdbRating : null
  };
}