import { supabase } from '../../lib/supabaseClient';

const OMDB_API_KEY = import.meta.env.VITE_OMDB_API_KEY;
export const BUSQUEDA_INICIAL = '';

const COLUMNAS_PELICULA_DB =
  'id, imdb_id, titulo, anio, genero, director, reparto, pais, idioma, premios, poster_url, sinopsis';

export function extraerImdbIdNumerico(imdbID) {
  if (!imdbID) return null;
  const digitos = String(imdbID).replace(/\D/g, '');
  if (!digitos) return null;
  const numero = Number(digitos);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

function normalizarPeliculaDb(fila) {
  const imdbNum = extraerImdbIdNumerico(fila.imdb_id);
  return {
    idDb: Number(fila.id),
    imdbIdNum: imdbNum,
    imdbID: imdbNum ? `tt${String(imdbNum).padStart(7, '0')}` : String(fila.imdb_id),
    Title: fila.titulo,
    Year: fila.anio || 'N/A',
    Poster: fila.poster_url || 'N/A',
    genero: fila.genero || null,
    director: fila.director || null,
    reparto: fila.reparto || null,
    pais: fila.pais || null,
    idioma: fila.idioma || null,
    premios: fila.premios || null,
    sinopsis: fila.sinopsis || null,
    origen: 'supabase'
  };
}

function normalizarPeliculaOmdb(item, mapaIdsDb = new Map()) {
  const imdbNum = extraerImdbIdNumerico(item.imdbID);
  const idDbExistente = imdbNum && mapaIdsDb.has(imdbNum) ? mapaIdsDb.get(imdbNum) : null;

  return {
    idDb: idDbExistente,
    imdbIdNum: imdbNum,
    imdbID: item.imdbID,
    Title: item.Title,
    Year: item.Year || 'N/A',
    Poster: item.Poster && item.Poster !== 'N/A' ? item.Poster : 'N/A',
    genero: null,
    director: null,
    reparto: null,
    pais: null,
    idioma: null,
    premios: null,
    sinopsis: null,
    origen: 'omdb'
  };
}

async function obtenerMapaIdsPorImdb(imdbNums) {
  const mapa = new Map();
  const idsValidos = [...new Set(imdbNums.filter((n) => Number.isSafeInteger(n) && n > 0))];

  if (idsValidos.length === 0) return mapa;

  const { data, error } = await supabase
    .from('peliculas')
    .select('id, imdb_id')
    .in('imdb_id', idsValidos);

  if (!error && Array.isArray(data)) {
    for (const fila of data) {
      const num = extraerImdbIdNumerico(fila.imdb_id);
      if (num) {
        mapa.set(num, Number(fila.id));
      }
    }
  }

  return mapa;
}

export async function buscarPeliculas(terminoBusqueda) {
  const termino = (terminoBusqueda ?? '').trim();

  if (!termino) {
    const { data: filasDb, error: errorDb } = await supabase
      .from('peliculas')
      .select(COLUMNAS_PELICULA_DB)
      .order('id', { ascending: false });

    if (!errorDb && Array.isArray(filasDb) && filasDb.length > 0) {
      return {
        peliculas: filasDb.map(normalizarPeliculaDb),
        fuente: 'supabase'
      };
    }

    return {
      peliculas: [],
      fuente: 'vacio'
    };
  }

  const { data: filasDb, error: errorDb } = await supabase
    .from('peliculas')
    .select(COLUMNAS_PELICULA_DB)
    .ilike('titulo', `%${termino}%`);

  const filasDbNormalizadas =
    !errorDb && Array.isArray(filasDb) ? filasDb.map(normalizarPeliculaDb) : [];

  const idsYaEnDb = new Set(
    filasDbNormalizadas.map((p) => p.imdbIdNum).filter(Boolean)
  );

  if (!OMDB_API_KEY) {
    if (filasDbNormalizadas.length > 0) {
      return {
        peliculas: filasDbNormalizadas,
        fuente: 'supabase'
      };
    }
    throw new Error('Falta configurar VITE_OMDB_API_KEY en las variables de entorno.');
  }

  const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(
    OMDB_API_KEY
  )}&s=${encodeURIComponent(termino)}&type=movie`;

  const resp = await fetch(url);
  const data = await resp.json();

  if (data.Response === 'False') {
    if (filasDbNormalizadas.length > 0) {
      return {
        peliculas: filasDbNormalizadas,
        fuente: 'supabase'
      };
    }
    throw new Error(
      data.Error === 'Movie not found!'
        ? 'No se encontraron películas con ese título.'
        : data.Error || 'No se pudo obtener el catálogo desde OMDb.'
    );
  }

  const resultados = Array.isArray(data.Search) ? data.Search : [];
  const imdbNums = resultados.map((item) => extraerImdbIdNumerico(item.imdbID));
  const mapaIdsDb = await obtenerMapaIdsPorImdb(imdbNums);

  const peliculasOmdbSinDuplicar = resultados
    .filter((item) => {
      const num = extraerImdbIdNumerico(item.imdbID);
      return !num || !idsYaEnDb.has(num);
    })
    .map((item) => normalizarPeliculaOmdb(item, mapaIdsDb));

  const combinadas = [...filasDbNormalizadas, ...peliculasOmdbSinDuplicar];

  return {
    peliculas: combinadas,
    fuente: filasDbNormalizadas.length > 0 ? 'combinado' : 'omdb'
  };
}

export async function obtenerIdsFavoritosUsuario(usuarioId) {
  if (!usuarioId) return new Set();

  const { data, error } = await supabase
    .from('lista_usuario_peliculas')
    .select('pelicula_id')
    .eq('usuario_id', usuarioId);

  if (error || !Array.isArray(data)) {
    return new Set();
  }

  return new Set(data.map((item) => Number(item.pelicula_id)));
}

export async function obtenerDetallePeliculaOMDb(imdbId) {
  const apiKey = import.meta.env.VITE_OMDB_API_KEY;
  const idLimpio = String(imdbId ?? '').trim();

  if (!idLimpio) {
    throw new Error('ID de película no válido.');
  }

  const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(
    apiKey
  )}&i=${encodeURIComponent(idLimpio)}&plot=full`;
  const respuesta = await fetch(url);

  if (!respuesta.ok) {
    throw new Error('Error de red al consultar OMDb.');
  }

  const data = await respuesta.json();
  if (data.Response === 'False') {
    throw new Error(data.Error || 'No se encontró la película.');
  }

  return data;
}

function tieneDatoUtil(valor) {
  return (
    Boolean(valor) &&
    String(valor).trim() !== '' &&
    valor !== 'N/A' &&
    valor !== 'No especificado'
  );
}

export async function obtenerDetalleCombinadoPelicula(idParam) {
  const limpio = String(idParam ?? '').trim();
  if (!limpio) {
    throw new Error('Identificador de película no válido.');
  }

  let filaDb = null;
  const imdbNum = extraerImdbIdNumerico(limpio);

  if (limpio.toLowerCase().startsWith('tt') && imdbNum) {
    const { data } = await supabase
      .from('peliculas')
      .select(COLUMNAS_PELICULA_DB)
      .eq('imdb_id', imdbNum)
      .maybeSingle();
    filaDb = data || null;
  } else if (/^\d+$/.test(limpio)) {
    const numId = Number(limpio);
    const { data: porId } = await supabase
      .from('peliculas')
      .select(COLUMNAS_PELICULA_DB)
      .eq('id', numId)
      .maybeSingle();

    if (porId) {
      filaDb = porId;
    } else {
      const { data: porImdb } = await supabase
        .from('peliculas')
        .select(COLUMNAS_PELICULA_DB)
        .eq('imdb_id', numId)
        .maybeSingle();
      filaDb = porImdb || null;
    }
  }

  const imdbStr = filaDb?.imdb_id
    ? `tt${String(extraerImdbIdNumerico(filaDb.imdb_id) || filaDb.imdb_id).padStart(7, '0')}`
    : limpio.toLowerCase().startsWith('tt')
      ? limpio
      : imdbNum
        ? `tt${String(imdbNum).padStart(7, '0')}`
        : null;

  const faltanCamposEnDb =
    !filaDb ||
    !tieneDatoUtil(filaDb.genero) ||
    !tieneDatoUtil(filaDb.director) ||
    !tieneDatoUtil(filaDb.reparto) ||
    !tieneDatoUtil(filaDb.pais) ||
    !tieneDatoUtil(filaDb.idioma) ||
    !tieneDatoUtil(filaDb.premios) ||
    !tieneDatoUtil(filaDb.sinopsis);

  let omdbData = null;
  if (faltanCamposEnDb && imdbStr) {
    try {
      omdbData = await obtenerDetallePeliculaOMDb(imdbStr);
    } catch (err) {
      if (!filaDb) throw err;
    }
  }

  if (!filaDb && !omdbData) {
    throw new Error('No se encontró la película.');
  }

  const repartoFinal = tieneDatoUtil(filaDb?.reparto)
    ? filaDb.reparto
    : omdbData?.Actors || filaDb?.reparto || 'N/A';

  const paisFinal = tieneDatoUtil(filaDb?.pais)
    ? filaDb.pais
    : omdbData?.Country || filaDb?.pais || 'N/A';

  const idiomaFinal = tieneDatoUtil(filaDb?.idioma)
    ? filaDb.idioma
    : omdbData?.Language || filaDb?.idioma || 'N/A';

  const premiosFinal = tieneDatoUtil(filaDb?.premios)
    ? filaDb.premios
    : omdbData?.Awards || filaDb?.premios || 'N/A';

  return {
    ...(omdbData || {}),
    idDb: filaDb ? Number(filaDb.id) : null,
    imdbID: omdbData?.imdbID || imdbStr || limpio,
    imdb_id: filaDb?.imdb_id ?? imdbNum ?? null,
    Title: filaDb?.titulo || omdbData?.Title || 'Sin título',
    Year: filaDb?.anio || omdbData?.Year || 'N/A',
    Genre: tieneDatoUtil(filaDb?.genero) ? filaDb.genero : omdbData?.Genre || filaDb?.genero || 'N/A',
    Director: tieneDatoUtil(filaDb?.director)
      ? filaDb.director
      : omdbData?.Director || filaDb?.director || 'N/A',
    Actors: repartoFinal,
    Country: paisFinal,
    Language: idiomaFinal,
    Awards: premiosFinal,
    Plot: filaDb?.sinopsis || omdbData?.Plot || 'N/A',
    Poster: filaDb?.poster_url || omdbData?.Poster || 'N/A'
  };
}

export async function asegurarPeliculaEnDb(pelicula, usuarioId = null) {
  const imdbNum = pelicula.imdbIdNum ?? extraerImdbIdNumerico(pelicula.imdbID);
  if (!imdbNum) {
    throw new Error('Identificador de película no válido.');
  }

  let genero = pelicula.genero?.trim() || '';
  let director = pelicula.director?.trim() || '';
  let reparto = pelicula.reparto?.trim() || pelicula.Actors?.trim() || '';
  let pais = pelicula.pais?.trim() || pelicula.Country?.trim() || '';
  let idioma = pelicula.idioma?.trim() || pelicula.Language?.trim() || '';
  let premios = pelicula.premios?.trim() || pelicula.Awards?.trim() || '';
  let sinopsis = pelicula.sinopsis?.trim() || pelicula.Plot?.trim() || '';
  let anio = pelicula.Year && pelicula.Year !== 'N/A' ? pelicula.Year : 'Sin año';
  let posterUrl = pelicula.Poster && pelicula.Poster !== 'N/A' ? pelicula.Poster : null;

  const faltaDetalle =
    !tieneDatoUtil(genero) ||
    !tieneDatoUtil(director) ||
    !tieneDatoUtil(reparto) ||
    !tieneDatoUtil(pais) ||
    !tieneDatoUtil(idioma) ||
    !tieneDatoUtil(premios) ||
    !tieneDatoUtil(sinopsis);

  if (faltaDetalle) {
    try {
      const imdbStr =
        pelicula.imdbID && String(pelicula.imdbID).startsWith('tt')
          ? String(pelicula.imdbID)
          : `tt${String(imdbNum).padStart(7, '0')}`;

      const detalle = await obtenerDetallePeliculaOMDb(imdbStr);

      if (!tieneDatoUtil(genero) && tieneDatoUtil(detalle?.Genre)) {
        genero = detalle.Genre;
      }
      if (!tieneDatoUtil(director) && tieneDatoUtil(detalle?.Director)) {
        director = detalle.Director;
      }
      if (!tieneDatoUtil(reparto) && tieneDatoUtil(detalle?.Actors)) {
        reparto = detalle.Actors;
      }
      if (!tieneDatoUtil(pais) && tieneDatoUtil(detalle?.Country)) {
        pais = detalle.Country;
      }
      if (!tieneDatoUtil(idioma) && tieneDatoUtil(detalle?.Language)) {
        idioma = detalle.Language;
      }
      if (!tieneDatoUtil(premios) && tieneDatoUtil(detalle?.Awards)) {
        premios = detalle.Awards;
      }
      if (!tieneDatoUtil(sinopsis) && tieneDatoUtil(detalle?.Plot)) {
        sinopsis = detalle.Plot;
      }
      if (anio === 'Sin año' && tieneDatoUtil(detalle?.Year)) {
        anio = detalle.Year;
      }
      if (!posterUrl && tieneDatoUtil(detalle?.Poster)) {
        posterUrl = detalle.Poster;
      }
    } catch (err) {
      console.warn('No se pudo completar el detalle desde OMDb antes de guardar:', err);
    }
  }

  const payload = {
    imdb_id: imdbNum,
    titulo: pelicula.Title,
    anio,
    genero: tieneDatoUtil(genero) ? genero : 'No especificado',
    director: tieneDatoUtil(director) ? director : 'No especificado',
    reparto: tieneDatoUtil(reparto) ? reparto : null,
    pais: tieneDatoUtil(pais) ? pais : null,
    idioma: tieneDatoUtil(idioma) ? idioma : null,
    premios: tieneDatoUtil(premios) ? premios : null,
    poster_url: posterUrl
  };

  if (tieneDatoUtil(sinopsis)) {
    payload.sinopsis = sinopsis;
  }

  if (usuarioId) {
    payload.creado_por = usuarioId;
  }

  const { data, error } = await supabase
    .from('peliculas')
    .upsert(payload, { onConflict: 'imdb_id' })
    .select('id')
    .single();

  if (error || !data) {
    throw error || new Error('No se pudo guardar la película en el catálogo.');
  }

  return Number(data.id);
}

export async function alternarFavoritoUsuario({ usuarioId, pelicula, favoritosIds }) {
  if (!usuarioId) {
    throw new Error('NO_AUTH');
  }

  const peliculaDbId = pelicula.idDb
    ? Number(pelicula.idDb)
    : await asegurarPeliculaEnDb(pelicula, usuarioId);
  pelicula.idDb = peliculaDbId;

  const yaEsta = favoritosIds.has(peliculaDbId);
  const siguiente = new Set(favoritosIds);

  if (yaEsta) {
    const { error } = await supabase
      .from('lista_usuario_peliculas')
      .delete()
      .eq('usuario_id', usuarioId)
      .eq('pelicula_id', peliculaDbId);

    if (error) throw error;
    siguiente.delete(peliculaDbId);
  } else {
    const { error } = await supabase
      .from('lista_usuario_peliculas')
      .insert({
        usuario_id: usuarioId,
        pelicula_id: peliculaDbId,
        estado: 'favorito'
      });

    if (error) throw error;
    siguiente.add(peliculaDbId);
  }

  return siguiente;
}