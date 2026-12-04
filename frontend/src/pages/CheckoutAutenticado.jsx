import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import { crearPedidoAutenticado } from "../services/checkoutService";
import { registrarEvento } from "../services/trackingService";
import "./ExperienciaCompra.css";

const moneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

function CheckoutAutenticado() {
  const { usuario, token } = useAuth();

  const {
    carrito,
    total,
    cargando,
    procesando: carritoProcesando,
    errorCarga,
    recargarCarrito,
  } = useCart();

  const navigate = useNavigate();

  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [requiereRevision, setRequiereRevision] = useState(false);

  const bloqueo = useRef(false);
  const eventoRegistrado = useRef(false);

  useEffect(() => {
    if (
      eventoRegistrado.current ||
      cargando ||
      errorCarga ||
      carrito.length === 0
    ) return;

    eventoRegistrado.current = true;

    registrarEvento("begin_checkout", {
      value: Number(total),
      currency: "ARS",
      items: carrito.map((producto) => ({
        item_id: producto.codigo || String(producto.id),
        item_name: producto.nombre,
        price: Number(producto.precio),
        quantity: Number(producto.cantidad),
      })),
    });
  }, [carrito, total, cargando, errorCarga]);

  const stockInsuficiente = carrito.some(
    (producto) =>
      producto.cantidad > producto.stock ||
      producto.cantidad < 1
  );

  async function confirmarPedido() {
    if (
      bloqueo.current ||
      cargando ||
      carritoProcesando ||
      errorCarga ||
      requiereRevision ||
      carrito.length === 0 ||
      stockInsuficiente
    ) return;

    bloqueo.current = true;
    setProcesando(true);
    setError("");

    try {
      const pedido = await crearPedidoAutenticado(token);

      recargarCarrito();

      navigate("/confirmacion", {
        state: { pedido },
        replace: true,
      });

    } catch (error) {
      setError(
        error.message || "No se pudo confirmar el pedido."
      );

      setRequiereRevision(true);
      recargarCarrito();

    } finally {
      bloqueo.current = false;
      setProcesando(false);
    }
  }

  return (
    <section className="checkout checkout-autenticado">
      <h1>Finalizar mi compra</h1>

      <p>Esta compra es simulada. No se realizará ningún cobro real.</p>

      <div className="checkout-cuenta">
        <h2>Datos de tu cuenta</h2>
        <p><strong>Cliente:</strong> {usuario.nombre}</p>
        <p><strong>Correo:</strong> {usuario.email}</p>
      </div>

      {cargando && (
        <p role="status">Consultando tu carrito...</p>
      )}

      {errorCarga && (
        <div>
          <p className="mensaje-error" role="alert">
            {errorCarga}
          </p>

          <button type="button" onClick={recargarCarrito}>
            Reintentar conexión
          </button>
        </div>
      )}

      {!cargando && !errorCarga && (
        <>
          {carrito.length === 0 ? (
            <p>Tu carrito está vacío.</p>
          ) : (
            <>
              <h2>Resumen del pedido</h2>

              {carrito.map((producto) => (
                <article className="checkout-producto" key={producto.id}>
                  <p>{producto.nombre}</p>
                  <p>Cantidad: {producto.cantidad}</p>
                  <p>
                    Subtotal: {moneda.format(
                      producto.precio * producto.cantidad
                    )}
                  </p>
                </article>
              ))}

              <h2 className="checkout-total">Total estimado: {moneda.format(total)}</h2>

              <p>
                El Backend verificará los precios y el stock
                antes de registrar el pedido.
              </p>

              {stockInsuficiente && (
                <p className="mensaje-error" role="alert">
                  Revisá las cantidades disponibles.
                </p>
              )}

              <button
                type="button"
                className="checkout-confirmar"
                onClick={confirmarPedido}
                disabled={
                  procesando ||
                  carritoProcesando ||
                  requiereRevision ||
                  stockInsuficiente
                }
                aria-busy={procesando}
              >
                {procesando
                  ? "Procesando pedido..."
                  : "Confirmar pedido simulado"}
              </button>
            </>
          )}
        </>
      )}

      {error && (
        <p className="mensaje-error" role="alert">
          {error}
        </p>
      )}

      {requiereRevision && (
        <p role="alert">
          Verificá si el pedido fue registrado antes de
          intentar otra compra.
        </p>
      )}

      {!procesando && (
        <Link className="checkout-volver" to="/carrito">Volver al carrito</Link>
      )}
    </section>
  );
}

export default CheckoutAutenticado;
