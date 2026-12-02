import { formatearFechaArgentina } from "../utils/fechas";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { listarMisPedidos } from "../services/pedidosService";
import PedidoDetalle from "../components/PedidoDetalle";
import "./Admin.css";

const moneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

const estados = {
  pending: "Pendiente",
  completed: "Completado",
  cancelled: "Cancelado",
};

function MisPedidos() {
  const { usuario, token } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();

  const seleccionado = pedidos.find(
    (pedido) => String(pedido.id) === searchParams.get("pedido")
  );

  const pedidoSeleccionado = seleccionado
    ? seleccionado.id
    : null;

  function setPedidoSeleccionado(id) {
    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      if (id === null) {
        parametros.delete("pedido");
      } else {
        parametros.set("pedido", String(id));
      }

      return parametros;
    }, { replace: true });
  }

  useEffect(() => {
    const controller = new AbortController();

    listarMisPedidos(token, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setPedidos(datos);
        setCargando(false);
        setError("");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        setError(error.message);
        setCargando(false);
      });

    return () => controller.abort();
  }, [token, revision]);

  function actualizarListado() {
    setCargando(true);
    setError("");
    setRevision((anterior) => anterior + 1);
  }

  return (
    <section className="admin-card">
      <h1>Mis pedidos</h1>

      <p>Hola, {usuario.nombre}.</p>
      <p>Consultá el historial y el estado de tus compras.</p>

      <button
        type="button"
        className="admin-boton-secundario"
        onClick={actualizarListado}
        disabled={cargando}
      >
        Actualizar pedidos
      </button>

      {cargando && (
        <p role="status">Cargando tus pedidos...</p>
      )}

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {!cargando && !error && (
        <>
          {pedidos.length === 0 ? (
            <div>
              <h3>Todavía no realizaste compras.</h3>
              <Link to="/productos">Explorar catálogo</Link>
            </div>
          ) : (
            <>
              <p>Pedidos registrados: {pedidos.length}</p>

              <div className="admin-tabla-contenedor">
                <table className="admin-tabla">
                  <thead>
                    <tr>
                      <th scope="col">Pedido</th>
                      <th scope="col">Fecha</th>
                      <th scope="col">Total</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Detalle</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pedidos.map((pedido) => (
                      <tr key={pedido.id}>
                        <td>#{pedido.id}</td>
                        <td>
                          {formatearFechaArgentina(pedido.created_at)}
                        </td>
                        <td>
                          {moneda.format(Number(pedido.total))}
                        </td>
                        <td>
                          {estados[pedido.status] || pedido.status}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-boton-secundario"
                            onClick={() =>
                              setPedidoSeleccionado(pedido.id)
                            }
                          >
                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {pedidoSeleccionado !== null && (
            <PedidoDetalle
              key={pedidoSeleccionado}
              id={pedidoSeleccionado}
              onCerrar={() => setPedidoSeleccionado(null)}
            />
          )}
        </>
      )}

      <p>Las compras de este entorno son simuladas.</p>

      <Link to="/productos">Volver al catálogo</Link>
    </section>
  );
}

export default MisPedidos;
