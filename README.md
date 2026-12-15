# Pelis El Cacho — Catálogo de Películas y Listas Personales

Aplicación web desarrollada con **React**, **Vite** y **React Router**, conectada a **Supabase** (utilizado como base de datos, autenticación y almacenamiento) y a la **API de OMDb** para explorar películas, administrar favoritos y gestionar la plataforma.

## Rutas principales

- **Catálogo (`/`)**: muestra películas provenientes de nuestra base de datos y de OMDb sin duplicados, con filtro de búsqueda y paginación de 15 películas por página.
- **Favoritos**: muestra la lista de películas favoritas del usuario, con paginación de 15 elementos por página manteniendo la página actual al quitar un título (y ajustándose sola si la última página queda vacía).
- **Detalle de película**: reúne información de Supabase y de OMDb para mostrar los datos completos de cada título.
- **Documentación (`/documentacion`)**: ruta pública que explica qué hace la aplicación, qué tecnologías utiliza, qué mejoras se pueden sumar a futuro y qué limitaciones tiene.
- **Cuenta y administración**: secciones para gestionar la sesión y opciones de cuenta, y paneles de administración para películas y usuarios.

## Origen de los datos y funcionalidades

- **Nuestra base de datos vs. OMDb**: el catálogo combina películas de nuestra base de datos con resultados de OMDb evitando duplicados, y sincroniza los favoritos de cada usuario en nuestra base de datos (o de forma local en el navegador si no está logueado).
- **Filtro y paginación**: permite filtrar resultados y recorrerlos de a 15 películas por página mediante botones de navegación.
- **Diseño responsive**: adaptado para verse bien tanto en pantallas de móviles como en tablets, laptops y escritorio.

## Tecnologías utilizadas

- **Frontend**: React, Vite, React Router y CSS.
- **Backend / Base de datos**: Supabase (base de datos, autenticación y almacenamiento).
- **API externa**: OMDb API.

## Variables de entorno

Creá un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
VITE_OMDB_API_KEY=tu_api_key_de_omdb
```
Importante aclarar que se necesita de una base de datos en Supabase con algunos
 permisos en las tablas para que puedan ser modificadas, además de un bucket generado para guardar los posters
 de las peliculas que cargue el administrador.
## Instalación y ejecución

1. Cloná el repositorio e instalá las dependencias:

```bash
npm install
```

2. Ejecutá el entorno de desarrollo:

```bash
npm run dev
```

3. Para generar el build de producción:

```bash
npm run build
```

## Mejoras a futuro

- Incorporar tráilers de las películas en la vista de detalle.
- Sumar más filtros y explorar más páginas de resultados externos.
- Agregar sistema de comentarios y valoraciones de usuarios(Importante para que tenga más sentido el registro de usuarios).
- Incorporar publicidad y monetización.

## Limitaciones actuales

- Límites en la cantidad de resultados que se muestran en la interfaz.
- Límite diario de solicitudes en el plan gratuito de OMDb (1.000 solicitudes por día).
- Dependencia de la API de OMDb para obtener información actualizada de las películas.
- Posibles problemas de rendimiento al cargar grandes cantidades de datos de forma simultánea (multi-usuario).