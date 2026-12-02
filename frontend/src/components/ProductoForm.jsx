import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import {
  crearProductoAdmin,
  actualizarProductoAdmin,
  listarCategoriasAdmin,
} from "../services/adminService";

function ProductoForm({ onCreado, onCancelar, productoEditar = null }) {
  const editando = Boolean(productoEditar);
  const { token } = useAuth();

  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    listarCategoriasAdmin(controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;
        setCategorias(datos);
        setCargando(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setError(error.message);
        setCargando(false);
      });

    return () => controller.abort();
  }, []);

  async function guardar(event) {
    event.preventDefault();

    if (procesando) return;

    const datos = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    setError("");

    if (!datos.name.trim() || !datos.code.trim()) {
      setError("Completá el nombre y el código.");
      return;
    }

    if (
      datos.regular_price &&
      Number(datos.regular_price) < Number(datos.price)
    ) {
      setError("El precio regular no puede ser menor al precio de venta.");
      return;
    }

    const producto = {
      name: datos.name.trim(),
      code: datos.code.trim(),
      description: datos.description.trim(),
      category_id: Number(datos.category_id),
      price: datos.price,
      regular_price: datos.regular_price || null,
      stock: Number(datos.stock),
      brand: datos.brand.trim() || null,
      color: datos.color.trim() || null,
    };

    setProcesando(true);

    try {
      let guardado;

      if (editando) {
        const cambios = Object.fromEntries(
          Object.entries(producto).filter(([campo, valor]) =>
            String(valor ?? "") !== String(productoEditar[campo] ?? "")
          )
        );

        if (Object.keys(cambios).length === 0) {
          onCancelar();
          return;
        }

        guardado = await actualizarProductoAdmin(
          token,
          productoEditar.id,
          cambios
        );
      } else {
        guardado = await crearProductoAdmin(token, producto);
      }
      onCreado(guardado);
    } catch (error) {
      setError(
        error instanceof TypeError
          ? "No pudimos conectar con el servidor. Actualizá el listado antes de reintentar."
          : error.message
      );
      setProcesando(false);
    }
  }

  return (
    <article className="admin-card admin-form-card">
      <h2>{editando ? "Editar producto" : "Nuevo producto"}</h2>
      <p>{editando ? "Actualizá los datos del producto." : "Completá los datos para incorporar un producto al catálogo."}</p>

      <form onSubmit={guardar}>
        <fieldset
          className="admin-form"
          disabled={procesando || cargando || categorias.length === 0}
        >
          <label htmlFor="producto-codigo">Código *</label>
          <input
            id="producto-codigo"
            name="code"
            defaultValue={productoEditar?.code ?? ""}
            maxLength={30}
            required
          />

          <label htmlFor="producto-nombre">Nombre *</label>
          <input
            id="producto-nombre"
            name="name"
            defaultValue={productoEditar?.name ?? ""}
            maxLength={200}
            required
          />

          <label htmlFor="producto-categoria">Categoría *</label>
          <select
            id="producto-categoria"
            name="category_id"
            defaultValue={productoEditar?.category_id ?? ""}
            required
          >
            <option value="">Seleccioná una categoría</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.name}
              </option>
            ))}
          </select>

          <label htmlFor="producto-descripcion">Descripción</label>
          <textarea
            id="producto-descripcion"
            name="description"
            defaultValue={productoEditar?.description ?? ""}
            rows={3}
          />

          <label htmlFor="producto-marca">Marca</label>
          <input
            id="producto-marca"
            name="brand"
            defaultValue={productoEditar?.brand ?? ""}
            maxLength={100}
          />

          <label htmlFor="producto-color">Color</label>
          <input
            id="producto-color"
            name="color"
            defaultValue={productoEditar?.color ?? ""}
            maxLength={50}
          />

          <label htmlFor="producto-precio">Precio de venta *</label>
          <input
            id="producto-precio"
            name="price"
            defaultValue={productoEditar?.price ?? ""}
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
            required
          />

          <label htmlFor="producto-regular">
            Precio regular (opcional)
          </label>
          <input
            id="producto-regular"
            name="regular_price"
            defaultValue={productoEditar?.regular_price ?? ""}
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
          />

          <label htmlFor="producto-stock">Stock disponible *</label>
          <input
            id="producto-stock"
            name="stock"
            defaultValue={productoEditar?.stock ?? ""}
            type="number"
            min="0"
            max="2147483647"
            step="1"
            required
          />

          <button
            className="admin-boton"
            type="submit"
            aria-busy={procesando}
          >
            {procesando ? "Guardando..." : editando ? "Guardar cambios" : "Guardar producto"}
          </button>
        </fieldset>

        {cargando && <p role="status">Cargando categorías...</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}

        <button
          className="admin-boton-secundario"
          type="button"
          onClick={onCancelar}
          disabled={procesando}
        >
          Cancelar
        </button>
      </form>
    </article>
  );
}

export default ProductoForm;
