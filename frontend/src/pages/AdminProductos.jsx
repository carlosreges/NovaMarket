import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  listarProductosAdmin,
  desactivarProductoAdmin,
  reactivarProductoAdmin,
} from "../services/adminService";
import ProductoForm from "../components/ProductoForm";
import "./Admin.css";

const moneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

function AdminProductos() {
  const { token } = useAuth();

  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [productoEditar, setProductoEditar] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    listarProductosAdmin(token, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setProductos(datos);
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
    setCargando(true);
    setError("");
    setRevision((anterior) => anterior + 1);
  }

  function productoCreado(producto) {
    setMostrarFormulario(false);
    setMensaje(
      (productoEditar
        ? "Producto actualizado correctamente: "
        : "Producto creado correctamente: ") + producto.name
    );
    setProductoEditar(null);
    setBusqueda("");
    actualizar();
  }

  async function cambiarEstado(producto) {
    if (cambiandoEstado || mostrarFormulario) return;

    const activo = producto.is_active;
    const accion = activo ? "desactivar" : "reactivar";

    if (!window.confirm(
      "¿Confirmas que deseas " + accion + " " + producto.name + "?"
    )) return;

    setCambiandoEstado(true);
    setErrorAccion("");
    setMensaje("");

    try {
      if (activo) {
        await desactivarProductoAdmin(token, producto.id);
      } else {
        await reactivarProductoAdmin(token, producto.id);
      }

      setMensaje(
        activo
          ? "Producto desactivado correctamente."
          : "Producto reactivado correctamente."
      );

      actualizar();
    } catch (error) {
      setErrorAccion(
        error instanceof TypeError
          ? "Error de conexion. Actualiza el listado antes de reintentar."
          : error.message
      );
    } finally {
      setCambiandoEstado(false);
    }
  }

  const activos = productos.filter(
    (producto) => producto.is_active
  );

  const stockTotal = activos.reduce(
    (total, producto) => total + Number(producto.stock),
    0
  );

  const filtrados = productos.filter((producto) => {
    const texto = [
      producto.name,
      producto.code || "",
    ].join(" ").toLowerCase();

    return texto.includes(busqueda.trim().toLowerCase());
  });

  return (
    <section className="admin-page">
      <div className="admin-encabezado">
        <Link to="/admin">Volver al panel</Link>
        <h1>Gestión de productos</h1>
        <p>Administrá el catálogo y el inventario de NovaMarket.</p>
      </div>

      {!cargando && !error && (
        <div className="admin-grid admin-indicadores">
          <article className="admin-card">
            <h2>Productos totales</h2>
            <strong>{productos.length}</strong>
          </article>

          <article className="admin-card">
            <h2>Productos activos</h2>
            <strong>{activos.length}</strong>
          </article>

          <article className="admin-card">
            <h2>Stock activo total</h2>
            <strong>{stockTotal}</strong>
          </article>
        </div>
      )}

      <div className="admin-acciones">
        <button
          type="button"
          className="admin-boton"
          onClick={() => {
            setMensaje("");
            setProductoEditar(null);
            setMostrarFormulario(true);
          }}
          disabled={mostrarFormulario || cambiandoEstado}
        >
          + Nuevo producto
        </button>
      </div>

      {errorAccion && (
        <p className="admin-error" role="alert">{errorAccion}</p>
      )}

      {mensaje && (
        <p className="admin-exito" role="status">{mensaje}</p>
      )}

      {mostrarFormulario && (
        <ProductoForm
          key={productoEditar ? productoEditar.id : "nuevo"}
          productoEditar={productoEditar}
          onCreado={productoCreado}
          onCancelar={() => {
            setMostrarFormulario(false);
            setProductoEditar(null);
          }}
        />
      )}

      <div className="admin-card">
        <div className="admin-herramientas">
          <div className="admin-buscador">
            <label htmlFor="buscar-admin">
              Buscar productos
            </label>

            <input
              id="buscar-admin"
              placeholder="Nombre o código"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="admin-boton"
            onClick={actualizar}
            disabled={cargando || cambiandoEstado}
          >
            Actualizar listado
          </button>
        </div>

        {cargando && (
          <p role="status">Cargando productos...</p>
        )}

        {error && (
          <p role="alert" className="admin-error">{error}</p>
        )}

        {!cargando && !error && (
          <>
            <p>{filtrados.length} productos encontrados</p>

            <div
              className="admin-tabla-contenedor"
              role="region"
              aria-label="Listado administrativo de productos"
              tabIndex={0}
            >
              <table className="admin-tabla">
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Producto</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filtrados.map((producto) => (
                    <tr key={producto.id}>
                      <td>{producto.code || "Sin código"}</td>
                      <td>{producto.name}</td>
                      <td>
                        {moneda.format(Number(producto.price))}
                      </td>
                      <td>{producto.stock}</td>
                      <td>
                        <span className={
                          producto.is_active
                            ? "admin-estado-activo"
                            : "admin-estado-inactivo"
                        }>
                          {producto.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-boton-secundario"
                          disabled={mostrarFormulario || cambiandoEstado}
                          onClick={() => {
                            setMensaje("");
                            setProductoEditar(producto);
                            setMostrarFormulario(true);
                            window.scrollTo({
                              top: 0,
                              behavior: "smooth",
                            });
                          }}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className={
                            producto.is_active
                              ? "admin-boton-desactivar"
                              : "admin-boton-reactivar"
                          }
                          disabled={mostrarFormulario || cambiandoEstado}
                          onClick={() => cambiarEstado(producto)}
                        >
                          {producto.is_active ? "Desactivar" : "Reactivar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filtrados.length === 0 && (
              <p>No se encontraron productos.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default AdminProductos;
