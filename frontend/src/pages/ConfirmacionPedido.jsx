
import { Link, useLocation } from "react-router-dom";
import "./ConfirmacionPedido.css";

function ConfirmacionPedido() {
  const location = useLocation();
  const pedido = location.state && location.state.pedido;

  if (!pedido || !pedido.id) {
    return (
      <section className="confirmacion-page">
        <div className="confirmacion-card confirmacion-card--empty">
          <div className="confirmacion-icono">ℹ️</div>

          <h2>Confirmación de pedido</h2>

          <p className="confirmacion-descripcion">
            Todavía no hay ningún pedido confirmado para mostrar.
          </p>

          <div className="confirmacion-acciones">
            <Link
              to="/productos"
              className="confirmacion-boton"
            >
              Volver al catálogo
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const conectadoBackend = pedido.origen === "backend";

  const estados = {
    pending: "Pendiente",
    completed: "Completado",
    cancelled: "Cancelado",
    CONFIRMADO: "Confirmado",
  };

  const estado = estados[pedido.status] || pedido.status;

  const formatearPrecio = (precio) =>
    Number(precio).toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
    });

  const fechaFormateada = pedido.fecha
    ? new Date(pedido.fecha).toLocaleString("es-AR")
    : "No disponible";

  const cancelado = pedido.status === "cancelled";

  return (
    <section className="confirmacion-page">
      <div className="confirmacion-card">

        <div className="confirmacion-icono">
          {cancelado ? "ℹ️" : "✅"}
        </div>

        <p className="confirmacion-badge">
          {conectadoBackend
            ? "Pedido registrado en QA"
            : "Pedido simulado registrado"}
        </p>

        <h2>
          {cancelado
            ? "Pedido cancelado"
            : "¡Pedido simulado confirmado!"}
        </h2>

        <p className="confirmacion-descripcion">
          {cancelado
            ? "Este pedido fue cancelado."
            : "Tu pedido se registró correctamente."}
          {" "}No se realizó ningún cobro real.
        </p>

        <div className="confirmacion-resumen">

          <div className="confirmacion-fila">
            <span className="confirmacion-etiqueta">
              Número de pedido
            </span>

            <span className="confirmacion-valor">
              {pedido.id}
            </span>
          </div>

          {pedido.tracking_code && (
            <div className="confirmacion-fila">
              <span className="confirmacion-etiqueta">
                Código de seguimiento
              </span>

              <span className="confirmacion-valor confirmacion-codigo">
                {pedido.tracking_code}
              </span>
            </div>
          )}

          <div className="confirmacion-fila">
            <span className="confirmacion-etiqueta">
              Fecha
            </span>

            <span className="confirmacion-valor">
              {fechaFormateada}
            </span>
          </div>

          <div className="confirmacion-fila">
            <span className="confirmacion-etiqueta">
              Estado
            </span>

            <span className="confirmacion-estado">
              {estado}
            </span>
          </div>

          <div className="confirmacion-fila confirmacion-fila--total">
            <span className="confirmacion-etiqueta">
              Total del pedido
            </span>

            <span className="confirmacion-total">
              {formatearPrecio(pedido.total)}
            </span>
          </div>
        </div>

        {Array.isArray(pedido.items) &&
          pedido.items.length > 0 && (
            <div className="confirmacion-productos">
              <h3>Resumen de productos</h3>

              <ul>
                {pedido.items.map((item) => (
                  <li key={item.codigo || item.product_id}>
                    <span>
                      {item.nombre} x {item.cantidad}
                    </span>

                    <strong>
                      {formatearPrecio(item.subtotal)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

        <div className="confirmacion-nota">

          {conectadoBackend ? (
            <>
              <p>
                El pedido fue registrado en la base de datos
                del entorno de pruebas.
              </p>

              <p>
                Conservá tu número de pedido como referencia.
                No incluye seguimiento de envíos ni pagos reales.
              </p>
            </>
          ) : (
            <>
              <p>
                Guardá tu código de seguimiento para esta
                demostración.
              </p>

              <p>
                Este pedido es simulado y se registra
                únicamente en el navegador.
              </p>
            </>
          )}

        </div>

        <div className="confirmacion-acciones">
          <Link
            to="/productos"
            className="confirmacion-boton"
          >
            Volver al catálogo
          </Link>

          <Link
            to="/carrito"
            className="confirmacion-boton confirmacion-boton--secundario"
          >
            Ir al carrito
          </Link>
        </div>
      </div>
    </section>
  );
}

export default ConfirmacionPedido;
