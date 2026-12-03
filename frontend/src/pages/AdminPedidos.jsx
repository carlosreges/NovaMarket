import { formatearFechaArgentina } from "../utils/fechas";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  listarPedidosAdmin,
  actualizarEstadoPedidoAdmin,
} from "../services/adminService";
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

function AdminPedidos() {
  const { token } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();

  const filtroURL = searchParams.get("estado");

  const filtro = [
    "pending",
    "completed",
    "cancelled",
  ].includes(filtroURL) ? filtroURL : "todos";

  function setFiltro(valor) {
    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      if (valor === "todos") {
        parametros.delete("estado");
      } else {
        parametros.set("estado", valor);
      }

      parametros.delete("pedido");

      return parametros;
    }, { replace: true });
  }
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const seleccionado = pedidos.find(
    (pedido) =>
      String(pedido.id) === searchParams.get("pedido")
  );

  const pedidoDetalle = seleccionado
    ? seleccionado.id
    : null;

  function setPedidoDetalle(id) {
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
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [errorAccion, setErrorAccion] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    listarPedidosAdmin(token, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setPedidos(datos);
        setCargando(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        setError(
          error instanceof TypeError
            ? "No pudimos conectar con el servidor."
            : error.message
        );

        setCargando(false);
      });

    return () => controller.abort();
  }, [token, revision]);

  function actualizar() {
    setError("");
    setCargando(true);
    setRevision((anterior) => anterior + 1);
  }

  async function cambiarEstado(pedido, nuevoEstado) {
    if (procesando || cargando || pedido.status !== "pending") {
      return;
    }

    const accion = nuevoEstado === "completed"
      ? "completar"
      : "cancelar";

    const aviso = nuevoEstado === "cancelled"
      ? " Se restaurara el stock cuando corresponda."
      : "";

    if (!window.confirm(
      "¿Confirmas que deseas " + accion +
      " el pedido #" + pedido.id + "?" + aviso
    )) {
      return;
    }

    setProcesando(true);
    setMensaje("");
    setErrorAccion("");

    try {
      await actualizarEstadoPedidoAdmin(
        token,
        pedido.id,
        nuevoEstado
      );

      setMensaje(
        "Pedido #" + pedido.id +
        " actualizado correctamente: " +
        estados[nuevoEstado]
      );

      setPedidoDetalle(null);
    } catch (error) {
      setErrorAccion(
        error instanceof TypeError
          ? "Error de conexion. Verifica el estado antes de reintentar."
          : error.message
      );
      setPedidoDetalle(null);
    } finally {
      actualizar();
      setProcesando(false);
    }
  }

  const pendientes = pedidos.filter(
    (pedido) => pedido.status === "pending"
  );

  const completados = pedidos.filter(
    (pedido) => pedido.status === "completed"
  );

  const cancelados = pedidos.filter(
    (pedido) => pedido.status === "cancelled"
  );

  const filtrados = pedidos.filter(
    (pedido) => filtro === "todos" || pedido.status === filtro
  );

  function accionesPedido(pedido) {
    return (
      <>
                        <button
                          type="button"
                          className="admin-boton-secundario"
                          disabled={procesando || cargando}
                          onClick={() => {
                            setPedidoDetalle(pedido.id);
                            window.scrollTo({
                              top: 0,
                              behavior: "smooth",
                            });
                          }}
                        >
                          Ver detalle
                        </button>

                        {pedido.status === "pending" && (
                          <>
                            <button
                              type="button"
                              className="admin-boton-reactivar"
                              disabled={procesando || cargando}
                              onClick={() =>
                                cambiarEstado(pedido, "completed")
                              }
                            >
                              Completar
                            </button>

                            <button
                              type="button"
                              className="admin-boton-desactivar"
                              disabled={procesando || cargando}
                              onClick={() =>
                                cambiarEstado(pedido, "cancelled")
                              }
                            >
                              Cancelar
                            </button>
                          </>
                        )}
      </>
    );
  }

  return (
    <section className="admin-page">
      <div className="admin-encabezado">
        <Link to="/admin">Volver al panel</Link>
        <h1>Gestión de pedidos</h1>
        <p>Consultá y administrá los pedidos de NovaMarket.</p>
      </div>

      {!cargando && !error && (
        <div className="admin-grid admin-indicadores">
          {[
            ["Pedidos totales", pedidos.length],
            ["Pendientes", pendientes.length],
            ["Completados", completados.length],
            ["Cancelados", cancelados.length],
          ].map(([titulo, cantidad]) => (
            <article className="admin-card" key={titulo}>
              <h2>{titulo}</h2>
              <strong>{cantidad}</strong>
            </article>
          ))}
        </div>
      )}

      {mensaje && (
        <p className="admin-exito" role="status">{mensaje}</p>
      )}

      {errorAccion && (
        <p className="admin-error" role="alert">{errorAccion}</p>
      )}

      {!cargando && !error && pedidoDetalle && (
        <PedidoDetalle
          key={pedidoDetalle}
          id={pedidoDetalle}
          onCerrar={() => setPedidoDetalle(null)}
        />
      )}

      <div className="admin-card admin-pedidos-listado">
        <div className="admin-herramientas">
          <div className="admin-buscador">
            <label htmlFor="filtro-pedidos">
              Filtrar por estado
            </label>

            <select
              id="filtro-pedidos"
              disabled={procesando}
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            >
              <option value="todos">Todos los pedidos</option>
              <option value="pending">Pendientes</option>
              <option value="completed">Completados</option>
              <option value="cancelled">Cancelados</option>
            </select>
          </div>

          <button
            type="button"
            className="admin-boton"
            onClick={actualizar}
            disabled={cargando || procesando}
          >
            Actualizar listado
          </button>
        </div>

        {cargando && (
          <p role="status">Cargando pedidos...</p>
        )}

        {error && (
          <p className="admin-error" role="alert">{error}</p>
        )}

        {!cargando && !error && (
          <>
            <p>{filtrados.length} pedidos encontrados</p>

            <ul className="admin-pedidos-movil" aria-label="Listado de pedidos">
              {filtrados.map((pedido) => (
                <li key={pedido.id}>
                  <div className="admin-pedido-cabecera">
                    <h3>Pedido #{pedido.id}</h3>
                    <span className={"pedido-" + pedido.status}>
                      {estados[pedido.status] || pedido.status}
                    </span>
                  </div>

                  <p>
                    Cliente: {pedido.user_name || "Invitado"}
                  </p>

                  <p>{formatearFechaArgentina(pedido.created_at)}</p>

                  <p className="admin-pedido-importe">
                    Total: {moneda.format(Number(pedido.total))}
                  </p>

                  <div className="admin-pedido-acciones">
                    {accionesPedido(pedido)}
                  </div>
                </li>
              ))}
            </ul>

            <div
              className="admin-tabla-contenedor admin-pedidos-escritorio"
              role="region"
              aria-label="Listado de pedidos"
              tabIndex={0}
            >
              <table className="admin-tabla">
                <thead>
                  <tr>
                    <th scope="col">Pedido</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Total</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filtrados.map((pedido) => (
                    <tr key={pedido.id}>
                      <td>#{pedido.id}</td>
                      <td>{pedido.user_name || "Invitado"}</td>
                      <td>
                        {formatearFechaArgentina(pedido.created_at)}
                      </td>
                      <td>
                        {moneda.format(Number(pedido.total))}
                      </td>
                      <td>
                        <span className={"pedido-" + pedido.status}>
                          {estados[pedido.status] || pedido.status}
                        </span>
                      </td>
                      <td>{accionesPedido(pedido)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filtrados.length === 0 && (
              <p>No se encontraron pedidos.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default AdminPedidos;
