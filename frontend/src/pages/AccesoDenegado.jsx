import { Link } from "react-router-dom";
import "./Login.css";

function AccesoDenegado() {
  return (
    <section className="login-page">
      <div className="login-card">
        <div className="login-card__encabezado">
          <h1>Acceso denegado</h1>
          <p>
            No tenés permisos para acceder a esta sección.
          </p>
        </div>

        <div className="login-card__pie">
          <Link to="/">Volver al inicio</Link>
          <Link to="/productos">Explorar productos</Link>
        </div>
      </div>
    </section>
  );
}

export default AccesoDenegado;
