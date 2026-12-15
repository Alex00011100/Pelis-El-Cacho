import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import '../../estilos/login.css';

function Login() {
  const { usuario, login, registro } = useAuth();
  const navigate = useNavigate();

  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validarFormulario = () => {
  const emailLimpio = email.trim();
  if (!emailLimpio || !emailRegex.test(emailLimpio)) {
    return 'Ingresá un correo electrónico válido.';
  }
  if (!password || password.length < 6) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (modoRegistro && nombre.trim().length < 2) {
    return 'Ingresá tu nombre para registrarte.';
  }

  return '';
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const errorValidacion = validarFormulario();
    if (errorValidacion) {
      setErrorMsg(errorValidacion);
      return;
    }

    setEnviando(true);
    try {
      if (modoRegistro) {
        const perfilCreado = await registro(nombre.trim(), email.trim(), password);
        if (perfilCreado) {
          navigate('/catalogo');
        } else {
          setInfoMsg('Cuenta creada. Revisá tu correo si requiere confirmación o iniciá sesión.');
          setModoRegistro(false);
          setPassword('');
        }
      } else {
        await login(email.trim(), password);
        navigate('/catalogo');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo completar la operación. Verificá tus datos.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="login-page">
      <div className="login-card">
        <header className="login-card__header">
          <h1 className="login-card__titulo">
            {modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
          </h1>
          <p className="login-card__subtitulo">
            {modoRegistro
              ? 'Registrate para guardar tus películas favoritas en Pelis El Cacho.'
              : 'Ingresá con tu cuenta para acceder a tus favoritos y gestión.'}
          </p>
        </header>

        {usuario && (
          <div className="login-alerta login-alerta--info">
            Ya tenés sesión iniciada como <strong>{usuario.nombre || usuario.email}</strong>.{' '}
            <Link className="login-link-inline" to="/catalogo">
              Ir al catálogo
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="login-alerta login-alerta--error" role="alert">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="login-alerta login-alerta--info" role="status">
            {infoMsg}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {modoRegistro && (
            <div className="login-campo">
              <label className="login-campo__label" htmlFor="login-nombre">
                Nombre
              </label>
              <input
                id="login-nombre"
                type="text"
                className="login-campo__input"
                placeholder="Gaby"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="login-campo">
            <label className="login-campo__label" htmlFor="login-email">
              Correo electrónico
            </label>
            <input
              id="login-email"
              type="email"
              className="login-campo__input"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="login-campo">
            <label className="login-campo__label" htmlFor="login-password">
              Contraseña
            </label>
            <input
              id="login-password"
              type="password"
              className="login-campo__input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={modoRegistro ? 'new-password' : 'current-password'}
              required
            />
          </div>

          <button
            type="submit"
            className="login-form__submit"
            disabled={enviando}
          >
            {enviando
              ? modoRegistro
                ? 'Registrando...'
                : 'Ingresando...'
              : modoRegistro
                ? 'Registrarme'
                : 'Iniciar sesión'}
          </button>
        </form>

        <footer className="login-card__footer">
          <button
            type="button"
            className="login-toggle-btn"
            onClick={() => {
              setModoRegistro((prev) => !prev);
              setErrorMsg('');
              setInfoMsg('');
            }}
          >
            {modoRegistro
              ? '¿Ya tenés cuenta? Iniciá sesión'
              : '¿No tenés cuenta? Registrate acá'}
          </button>
        </footer>
      </div>
    </section>
  );
}

export default Login;