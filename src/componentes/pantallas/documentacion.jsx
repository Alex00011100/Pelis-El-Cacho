import '../../estilos/documentacion.css';
import logo from '../../assets/logo.png';
function Documentacion() {
  return (
    <section className="doc-page">
      <header className="doc-header">
        <h1>Documentación del proyecto</h1>
        <p>
          Cómo está construida la aplicación, qué tecnologías utiliza y qué
          mejoras pensamos sumar más adelante.
        </p>
      </header>
      
      <div className="doc-grid">
        <article className="doc-card">
          <h2>Qué hace la aplicación</h2>
          <p>
            Funciona como un catálogo de peliculas el cual es una combinación de resultados de Supabase (tabla peliculas, nuestra base de datos) y la API de OMDb (Open Movie Database). Permite a los usuarios registrados buscar películas, agregarlas a favoritos y ver detalles de cada película. La búsqueda se realiza tanto en la base de datos local como
            con la API de OMDb evitando duplicados, sincroniza los favoritos por
            usuario en la base de datos (o en localstorage para usuarios no logeados
            ) y muestra los resultados de a 15 tarjetas por página en
            cada.
          </p>
          <p>
            La vista de detalle unifica los datos de la base local y OMDb, y el
            panel de administración permite gestionar películas, administrar los usuarios existentes,
            darlos de baja y cambiar sus roles. La aplicación es responsive y accesible desde cualquier dispositivo.
          </p>
        </article>

        <article className="doc-card">
          <h2>Tecnologías utilizadas</h2>
          <ul>
            <li>React + Vite + React Router para la interfaz y el ruteo.</li>
            <li>Supabase para base de datos PostgreSQL, autenticación y Storage.</li>
            <li>OMDb API para búsqueda y metadatos de películas.</li>
          </ul>
        </article>

        <article className="doc-card">
          <h2>Mejoras a futuro</h2>
          <ul>
            <li>
              <strong>Tráilers de películas:</strong> incorporar reproductor o enlace
              a tráilers en la vista de detalle de cada película.
            </li>
            <li>
              Filtros adicionales por género o año y exploración de más páginas
              en búsquedas externas.
            </li>
            <li>
                Agregar un sistema de comentarios y valoraciones para que los usuarios puedan interactuar con las películas(Importante para que tenga más sentido el registro de usuarios).
            </li>
            <li>
                Agregar publicidad y monetización para generar ingresos a través de la aplicación.
            </li>
          </ul>
        </article>
        
        <article className="doc-card">
            <h2>Algunas limitaciones de la APP</h2>
            <ul>
                <li>Limitaciones en la cantidad de resultados que se pueden mostrar en la interfaz.</li>
                <li>Al usar la API de OMDb de forma gratuita, hay límites en la cantidad de solicitudes que se pueden hacer por día(1000 solicitudes por día).</li>
                <li>Dependencia de la API de OMDb para obtener información actualizada de las películas.</li>
                <li>Posibles problemas de rendimiento al cargar grandes cantidades de datos simultáneamente(multi-usuario).</li>
            </ul>
        </article>
        <div className="doc-banner">
        <img src={logo} alt="Logo de la aplicación" />
      </div>
      </div>
      
    </section>
  );
}

export default Documentacion;