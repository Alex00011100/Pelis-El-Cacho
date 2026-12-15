import '../../estilos/footer.css';

function Footer() {
  const anioActual = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer__contenido">
        <p className="footer__texto">
          © {anioActual} <strong>Galarza García Alex</strong> · Todos los derechos reservados.
        </p>
        <p className="footer__docente">
          Profesor: Agustín Perez, ISFT N° 118
        </p>
      </div>
    </footer>
  );
}

export default Footer;