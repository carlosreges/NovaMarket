import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import "./Admin.css";

function Admin() {
  const { usuario } = useAuth();

  return (
    <section className="admin-page">
      <div className="admin-encabezado">
        <span className="admin-etiqueta">
          Administración
        </span>

        <h1>Panel administrativo</h1>

        <p>Bienvenido, {usuario.nombre}.</p>
        <p>Gestioná los productos, el inventario y los pedidos de NovaMarket.</p>
      </div>

      <div className="admin-grid">
        <article className="admin-card">
          <h2>Productos</h2>
          <p>Alta, edición y baja de productos del catálogo.</p>
          <Link className="admin-boton" to="/admin/productos">Gestionar productos</Link>
        </article>

        <article className="admin-card">
          <h2>Inventario</h2>
          <p>Consultá el stock disponible de cada producto.</p>
          <span>Próximamente</span>
        </article>

        <article className="admin-card">
          <h2>Pedidos</h2>
          <p>Consultá los pedidos y gestioná sus estados.</p>
          <Link className="admin-boton" to="/admin/pedidos">
            Gestionar pedidos
          </Link>
        </article>

        <article className="admin-card">
          <h2>Reportes</h2>
          <p>Indicadores comerciales y actividad de la tienda.</p>
          <span>Próximamente</span>
        </article>
      </div>
    </section>
  );
}

export default Admin;
