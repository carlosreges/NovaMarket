import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import logoNovaMarket from "../assets/logo-novamarket.png";

function Navbar() {
  const {
    usuario,
    isAuthenticated,
    isAdmin,
    logout,
  } = useAuth();

  const navigate = useNavigate();

  function cerrarSesion() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header>
      <nav aria-label="Navegación principal">
        <Link to="/" aria-label="NovaMarket - Ir al inicio">
          <img
            src={logoNovaMarket}
            alt="NovaMarket"
            style={{
              width: "180px",
              height: "auto",
              display: "block",
            }}
          />
        </Link>

        <div>
          <Link to="/">Inicio</Link>
          <Link to="/productos">Productos</Link>
          <Link to="/carrito">Carrito</Link>

          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link to="/admin">Administración</Link>
              )}

              {!isAdmin && (
                <Link to="/mis-pedidos">Mis pedidos</Link>
              )}

              <span>Hola, {usuario.nombre}</span>

              <button type="button" onClick={cerrarSesion}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <Link to="/login">Ingresar</Link>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
