
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { useCart } from "../context/useCart";
import { registrarEvento } from "../services/trackingService";

function Carrito() {
  const {
    carrito,
    actualizarCantidad,
    eliminarProducto,
    total,
    carritoAutenticado,
    cargando,
    procesando,
    errorCarga,
    errorOperacion,
    recargarCarrito,
  } = useCart();

  const ocupado = Boolean(
    cargando || procesando || errorCarga
  );

  const vistaRegistrada = useRef(false);

  // Registrar una visita al carrito por montaje.
  // No volver a registrar por cambios de cantidad.
  useEffect(() => {
    if (vistaRegistrada.current || cargando || errorCarga) return;

    vistaRegistrada.current = true;

    registrarEvento("view_cart", {
      items: carrito.map((producto) => ({
        item_id: producto.codigo ?? String(producto.id),
        item_name: producto.nombre,
        price: Number(producto.precio),
        quantity: Number(producto.cantidad),
      })),
      value: Number(total),
      currency: "ARS",
    });
  }, [carrito, total, cargando, errorCarga]);

  const formatoPrecio = (precio) =>
    Number(precio).toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
    });

  return (
    <section className="carrito">
      <h1>Mi carrito de compras</h1>

      {carritoAutenticado && (
        <p>Tu carrito se guarda en tu cuenta.</p>
      )}

      {cargando && (
        <p role="status">Actualizando carrito...</p>
      )}

      {procesando && (
        <p role="status">Guardando cambios...</p>
      )}

      {errorCarga && (
        <div>
          <p className="mensaje-error" role="alert">
            {errorCarga}
          </p>
          <button type="button" onClick={recargarCarrito}>
            Reintentar conexion
          </button>
        </div>
      )}

      {errorOperacion && (
        <p className="mensaje-error" role="alert">
          {errorOperacion}
        </p>
      )}

      {(errorCarga || (cargando && carrito.length === 0)) ? null : carrito.length === 0 ? (
        <div className="carrito-vacio">
          <div
            className="carrito-vacio__icono"
            aria-hidden="true"
          >
            🛒
          </div>

          <h2>Tu carrito está vacío</h2>

          <p>
            Todavía no agregaste productos.
            Explorá nuestro catálogo y encontrá
            lo que necesitás.
          </p>

          <Link
            to="/productos"
            className="carrito-boton"
          >
            Explorar productos
          </Link>

          <p className="carrito-vacio__nota">
            Versión de demostración de NovaMarket.
          </p>
        </div>
      ) : (
        <div className="carrito-contenido">
          <div className="carrito-productos">
            {carrito.map((item) => {
              const cantidad = Number(item.cantidad) || 1;
              const stock = Number(item.stock);

              return (
                <article
                  key={item.id}
                  className="carrito-item"
                >
                  {item.imagen && (
                    <img
                      src={item.imagen}
                      alt={item.nombre}
                      className="carrito-imagen"
                      loading="lazy"
                    />
                  )}

                  <div className="carrito-item-info">
                    <h2>{item.nombre}</h2>

                    <p>
                      Precio: {formatoPrecio(item.precio)}
                    </p>

                    <div className="carrito-cantidad">
                      <label htmlFor={`cantidad-${item.id}`}>
                        Cantidad:
                      </label>

                      <div className="cantidad-controles">
                        <button
                          type="button"
                          disabled={ocupado || cantidad <= 1}
                          aria-label={`Disminuir cantidad de ${item.nombre}`}
                          onClick={() =>
                            actualizarCantidad(
                              item.id,
                              cantidad - 1
                            )
                          }
                        >
                          −
                        </button>

                        <input
                          id={`cantidad-${item.id}`}
                          type="number"
                          disabled={ocupado}
                          readOnly={Boolean(carritoAutenticado)}
                          min="1"
                          max={item.stock}
                          value={item.cantidad}
                          onChange={(e) =>
                            actualizarCantidad(
                              item.id,
                              e.target.value
                            )
                          }
                        />

                        <button
                          type="button"
                          disabled={
                            ocupado || Number.isFinite(stock) &&
                            cantidad >= stock
                          }
                          aria-label={`Aumentar cantidad de ${item.nombre}`}
                          onClick={() =>
                            actualizarCantidad(
                              item.id,
                              cantidad + 1
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <p className="carrito-subtotal">
                      Subtotal:{" "}
                      {formatoPrecio(
                        item.precio * cantidad
                      )}
                    </p>

                    <button
                      type="button"
                      className="carrito-eliminar"
                      disabled={ocupado}
                      onClick={() =>
                        eliminarProducto(item.id)
                      }
                    >
                      Eliminar producto
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="carrito-resumen">
            <h2>Resumen de compra</h2>

            <div className="carrito-total">
              <span>Total</span>
              <strong>{formatoPrecio(total)}</strong>
            </div>

            {ocupado ? (
              <button
                type="button"
                className="carrito-boton"
                disabled
              >
                Actualizando carrito...
              </button>
            ) : (
              <Link
                to="/checkout"
                className="carrito-boton"
              >
                Continuar al checkout
              </Link>
            )}

            <Link
              to="/productos"
              className="carrito-seguir"
            >
              Seguir explorando productos
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}

export default Carrito;
