import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { obtenerPedidoAdmin } from "../services/adminService";

const moneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

const estados = {
  pending: "Pendiente",
  completed: "Completado",
  cancelled: "Cancelado",
};

function PedidoDetalle({ id, onCerrar }) {
  const { token } = useAuth();

  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    obtenerPedidoAdmin(token, id, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setPedido(datos);
        setCargando(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        setError(error.message);
        setCargando(false);
      });

    return () => controller.abort();
  }, [token, id]);

  return (
    <article className="admin-card admin-detalle-pedido">
      <div className="admin-herramientas">
        <h2>Detalle del pedido #{id}</h2>

        <button
          type="button"
          className="admin-boton-secundario"
          onClick={onCerrar}
        >
          Cerrar detalle
        </button>
      </div>

      {cargando && <p role="status">Cargando detalle...</p>}

      {error && (
        <p className="admin-error" role="alert">{error}</p>
      )}

      {pedido && (
        <>
          <p>
            <strong>Estado: </strong>
            {estados[pedido.status] || pedido.status}
          </p>

          <p>
            <strong>Método de pago: </strong>
            {pedido.payment_method}
          </p>

          <div className="admin-tabla-contenedor">
            <table className="admin-tabla">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Precio unitario</th>
                  <th scope="col">Subtotal</th>
                </tr>
              </thead>

              <tbody>
                {(pedido.items || []).map((item, indice) => (
                  <tr key={item.id || indice}>
                    <td>
                      {item.product_name || item.name || "Producto #" + item.product_id}
                    </td>
                    <td>{item.quantity}</td>
                    <td>
                      {moneda.format(Number(item.unit_price))}
                    </td>
                    <td>
                      {moneda.format(
                        Number(item.unit_price) * Number(item.quantity)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="admin-total-pedido">
            Total: {moneda.format(Number(pedido.total))}
          </p>

          <p>El pago de este pedido es simulado.</p>
        </>
      )}
    </article>
  );
}

export default PedidoDetalle;
