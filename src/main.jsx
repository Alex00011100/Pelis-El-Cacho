import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider }  from './context/authContext.jsx'
import { FavoritosProvider } from './context/favoritosContext.jsx'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <FavoritosProvider>
        <BrowserRouter>
        <App />
        </BrowserRouter>
      </FavoritosProvider>
    </AuthProvider>

  </StrictMode>
)
