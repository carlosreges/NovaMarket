import { useEffect } from "react";
import { actualizarSeoPorRuta } from "../utils/seo";
import { Outlet, useLocation } from "react-router-dom";
import { useCart } from "../context/useCart";
import Navbar from "./Navbar";
import Footer from "./Footer";

function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    actualizarSeoPorRuta(pathname);
  }, [pathname]);

  const {
    carritoAutenticado,
    cargando,
    procesando,
    errorCarga,
    errorOperacion,
    recargarCarrito,
  } = useCart();

  const mostrarEstado = carritoAutenticado && (
    pathname === "/productos" ||
    pathname.startsWith("/productos/")
  );
  return (
    <div className="site-layout">
      <Navbar />
      <main id="contenido-principal" className="site-main">
        {mostrarEstado && (
          <section aria-label="Estado del carrito">
            {cargando && (
              <p role="status">Actualizando carrito...</p>
            )}

            {procesando && (
              <p role="status">Guardando producto...</p>
            )}

            {errorCarga && (
              <div>
                <p role="alert" className="mensaje-error">
                  {errorCarga}
                </p>
                <button
                  type="button"
                  onClick={recargarCarrito}
                >
                  Reintentar conexión
                </button>
              </div>
            )}

            {errorOperacion && (
              <p role="alert" className="mensaje-error">
                {errorOperacion}
              </p>
            )}
          </section>
        )}

        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default Layout;
