import { useState } from 'react'
import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom'
// importación de componentes
import NavBar from './componentes/render/navBar.jsx'
import Footer from './componentes/render/footer.jsx'
import Login from './componentes/pantallas/login.jsx'
import Catalogo from './componentes/pantallas/catalogo.jsx'
import Favoritos from './componentes/pantallas/favoritos.jsx'
import Opciones from './componentes/pantallas/opciones.jsx'
import RutaPrivada from './componentes/logica/rutaPrivada.jsx'
import DetallePelicula from './componentes/pantallas/detallePelicula.jsx'
import RutaAdmin from './componentes/logica/rutaAdmin.jsx'
import AdminUsuarios from './componentes/pantallas/admin/adminUsuarios.jsx'
import AdminPeliculas from './componentes/pantallas/admin/adminPeliculas.jsx'
import Documentacion from './componentes/pantallas/documentacion.jsx'
function App() {


  return (
    <div className="app-layout">
      <NavBar />
      <main className="app-main">
        {/* RUTAS */}
        <Routes>
          {/* Rutas publicas*/}
          <Route path="/" element={<Navigate to="/catalogo" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/catalogo" element={<Catalogo />} /> 
          <Route path="/favoritos" element={<Favoritos />} />
          <Route path="/pelicula/:id" element={<DetallePelicula />} />
          <Route path="/documentacion" element={<Documentacion />} />
          {/* Ruta para usuarios registrados */}
          <Route element={<RutaPrivada />}>
          <Route path="/opciones" element={<Opciones />} />
          </Route>
          {/* Ruta para usuarios administradores */}
          <Route element={<RutaAdmin />}>
            <Route path="/admin/usuarios" element={<AdminUsuarios />} />
            <Route path="/admin/peliculas" element={<AdminPeliculas />} />
          </Route>
          <Route path="*" element={<Navigate to="/catalogo" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
