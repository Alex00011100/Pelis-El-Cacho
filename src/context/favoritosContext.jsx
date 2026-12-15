/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useEffect, useCallback, useContext } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { useAuth } from './authContext';
import { asegurarPeliculaEnDb, extraerImdbIdNumerico } from '../componentes/logica/peliculasLogica.js';

export const FavoritosContext = createContext();

const CLAVE_FAVS_INVITADO = 'favoritos_invitado_v1';
const CLAVE_FAVS_LEGADO = 'favoritos';

const leerFavoritosStorage = () => {
  const raw = localStorage.getItem(CLAVE_FAVS_INVITADO) ?? localStorage.getItem(CLAVE_FAVS_LEGADO);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(CLAVE_FAVS_INVITADO);
    localStorage.removeItem(CLAVE_FAVS_LEGADO);
    return [];
  }
};

const guardarFavoritosStorage = (lista) => {
  try {
    localStorage.setItem(CLAVE_FAVS_INVITADO, JSON.stringify(lista));
  } catch {
    // Ignorar si el almacenamiento no está disponible
  }
};

const borrarFavoritosInvitadoStorage = () => {
  try {
    localStorage.removeItem(CLAVE_FAVS_INVITADO);
    localStorage.removeItem(CLAVE_FAVS_LEGADO);
  } catch {
    // Ignorar si el almacenamiento no está disponible
  }
};

export const obtenerClaveFavorito = (item) => {
  if (!item) return null;
  if (item.id !== undefined && item.id !== null) return `db:${Number(item.id)}`;
  if (item.idDb !== undefined && item.idDb !== null) return `db:${Number(item.idDb)}`;
  const imdbNum = extraerImdbIdNumerico(item.imdb_id ?? item.imdbID);
  if (imdbNum) return `imdb:${imdbNum}`;
  const str = String(item?.imdbID ?? item?.imdb_id ?? item ?? '').trim();
  return str ? `raw:${str}` : null;
};

function resolverIdPeliculaDb(itemOId, listaFavoritos = []) {
  const esObjeto = typeof itemOId === 'object' && itemOId !== null;
  const itemRef = esObjeto ? itemOId : null;

  const directo = Number(itemRef?.id ?? itemRef?.idDb ?? (!esObjeto ? itemOId : 0));
  if (Number.isSafeInteger(directo) && directo > 0) {
    return directo;
  }

  const imdbNum = extraerImdbIdNumerico(
    itemRef?.imdb_id ?? itemRef?.imdbID ?? (!esObjeto ? itemOId : null)
  );
  if (imdbNum && Array.isArray(listaFavoritos)) {
    const encontrada = listaFavoritos.find(
      (fav) => extraerImdbIdNumerico(fav?.imdb_id ?? fav?.imdbID) === imdbNum
    );
    const idEncontrado = Number(encontrada?.id ?? encontrada?.idDb);
    if (Number.isSafeInteger(idEncontrado) && idEncontrado > 0) {
      return idEncontrado;
    }
  }

  return 0;
}

export function FavoritosProvider({ children }) {
  const { usuario } = useAuth();
  const usuarioId = usuario?.id ?? null;

  const [favoritos, setFavoritos] = useState(() =>
    usuarioId ? [] : leerFavoritosStorage()
  );
  const [cargandoFavoritos, setCargandoFavoritos] = useState(true);

  const cargarFavoritos = useCallback(async () => {
    setCargandoFavoritos(true);

    if (!usuarioId) {
      setFavoritos(leerFavoritosStorage());
      setCargandoFavoritos(false);
      return;
    }

    // Al iniciar sesión, limpia cualquier lista de invitado guardada en localStorage
    borrarFavoritosInvitadoStorage();

    const { data, error } = await supabase
      .from('lista_usuario_peliculas')
      .select('pelicula_id, peliculas(*)')
      .eq('usuario_id', usuarioId)
      .eq('estado', 'favorito');

    if (!error && Array.isArray(data)) {
      const peliculasDb = data
        .map((fila) => {
          if (!fila.peliculas) return null;
          return {
            ...fila.peliculas,
            id: Number(fila.peliculas.id)
          };
        })
        .filter(Boolean);
      setFavoritos(peliculasDb);
    } else {
      setFavoritos([]);
    }

    setCargandoFavoritos(false);
  }, [usuarioId]);

  useEffect(() => {
    cargarFavoritos();
  }, [cargarFavoritos]);

  const esFavorito = useCallback(
    (item) => {
      const clave = obtenerClaveFavorito(item);
      if (!clave) return false;
      const imdbNum = extraerImdbIdNumerico(item?.imdb_id ?? item?.imdbID);
      const idNum = Number(item?.id ?? item?.idDb);

      return favoritos.some((fav) => {
        if (obtenerClaveFavorito(fav) === clave) return true;
        if (idNum && Number(fav?.id) === idNum) return true;
        if (imdbNum && extraerImdbIdNumerico(fav?.imdb_id ?? fav?.imdbID) === imdbNum) {
          return true;
        }
        return false;
      });
    },
    [favoritos]
  );

  async function agregarFavorito(item) {
    const clave = obtenerClaveFavorito(item);
    if (!clave) return null;

    if (!usuarioId) {
      setFavoritos((prev) => {
        if (prev.some((f) => obtenerClaveFavorito(f) === clave)) return prev;
        const actualizada = [...prev, item];
        guardarFavoritosStorage(actualizada);
        return actualizada;
      });
      return null;
    }

    const prevFavoritos = favoritos;
    const peliculaDbId =
      item.id ?? item.idDb ?? (await asegurarPeliculaEnDb(item, usuarioId));
    const idNum = Number(peliculaDbId);
    if (!idNum) return null;

    if (typeof item === 'object' && item !== null) {
      item.id = idNum;
      item.idDb = idNum;
    }

    const itemConId = { ...item, id: idNum, idDb: idNum };

    setFavoritos((prev) =>
      prev.some((f) => Number(f.id) === idNum) ? prev : [...prev, itemConId]
    );

    const { error } = await supabase
      .from('lista_usuario_peliculas')
      .insert([
        {
          usuario_id: usuarioId,
          pelicula_id: idNum,
          estado: 'favorito'
        }
      ]);

    if (error) {
      setFavoritos(prevFavoritos);
      throw error;
    }

    return idNum;
  }

  async function eliminarFavorito(itemOId) {
    const esObjeto = typeof itemOId === 'object' && itemOId !== null;
    const itemRef = esObjeto ? itemOId : null;

    if (!usuarioId) {
      setFavoritos((prev) => {
        const filtrada = prev.filter((item) => {
          if (itemRef) {
            return obtenerClaveFavorito(item) !== obtenerClaveFavorito(itemRef);
          }
          const idParam = Number(itemOId);
          const imdbParam = extraerImdbIdNumerico(itemOId);
          const strParam = String(itemOId ?? '').trim();

          const coincideId = idParam && Number(item?.id) === idParam;
          const coincideImdbNum =
            imdbParam &&
            extraerImdbIdNumerico(item?.imdb_id ?? item?.imdbID) === imdbParam;
          const coincideStr =
            strParam &&
            String(item?.imdbID ?? item?.imdb_id ?? '').trim() === strParam;

          return !coincideId && !coincideImdbNum && !coincideStr;
        });
        guardarFavoritosStorage(filtrada);
        return filtrada;
      });
      return;
    }

    const idPeliculaDb = resolverIdPeliculaDb(itemOId, favoritos);
    if (!idPeliculaDb) return;

    const prevFavoritos = favoritos;

    setFavoritos((prev) => prev.filter((item) => Number(item.id) !== idPeliculaDb));

    const { error } = await supabase
      .from('lista_usuario_peliculas')
      .delete()
      .eq('usuario_id', usuarioId)
      .eq('pelicula_id', idPeliculaDb)
      .eq('estado', 'favorito');

    if (error) {
      setFavoritos(prevFavoritos);
      throw error;
    }
  }

  async function alternarFavorito(item) {
    if (esFavorito(item)) {
      await eliminarFavorito(item);
    } else {
      await agregarFavorito(item);
    }
  }

  return (
    <FavoritosContext.Provider
      value={{
        favoritos,
        setFavoritos,
        cargandoFavoritos,
        esFavorito,
        agregarFavorito,
        eliminarFavorito,
        alternarFavorito,
        recargarFavoritos: cargarFavoritos
      }}
    >
      {children}
    </FavoritosContext.Provider>
  );
}

export const useFavoritosContext = () => useContext(FavoritosContext);

export default FavoritosProvider;