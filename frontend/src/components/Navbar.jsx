import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import logoNovaMarket from "../assets/logo-novamarket.webp";

function Navbar() {
  const {
    usuario,
    isAuthenticated,
    isAdmin,
    logout,
  } = useAuth();

  const navigate = useNavigate();

  function buscarProducto(event) {
    event.preventDefault();

    const formulario = event.currentTarget;
    const datos = new FormData(formulario);
    const termino = String(datos.get("busqueda") || "").trim();

    const parametros = new URLSearchParams();

    if (termino) {
      parametros.set("busqueda", termino);
    }

    navigate({
      pathname: "/productos",
      search: parametros.toString(),
    });

    formulario.reset();
  }

  function cerrarSesion() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header>
      <nav className="navbar-principal" aria-label="Navegación principal">
        <Link to="/" aria-label="NovaMarket - Ir al inicio">
          <img
            src={logoNovaMarket}
            alt="NovaMarket"
            style={{
              width: "180px",
              maxWidth: "100%",
              height: "auto",
              display: "block",
              backgroundColor: "#ffffff",
              padding: "8px 12px",
              borderRadius: "12px",
              boxSizing: "border-box",
            }}
          />
        </Link>

        <form
          className="navbar-buscador"
          role="search"
          aria-label="Buscar en el catálogo"
          onSubmit={buscarProducto}
        >
          <input
            type="search"
            name="busqueda"
            aria-label="Buscar productos"
            placeholder="¿Qué producto estás buscando?"
            maxLength={120}
          />

          <button type="submit">Buscar</button>
        </form>

        <div className="navbar-enlaces">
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
