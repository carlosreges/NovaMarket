
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import { productosDemo } from "../data/productosDemo";
import { useCart } from "../context/useCart";

import {
  obtenerProductos,
  obtenerCategorias,
} from "../services/productosService";

import { adaptarProductos } from "../services/productosAdapter";
import { registrarEvento } from "../services/trackingService";

// API desactivada hasta que Backend esté disponible.
const USAR_API = import.meta.env.VITE_USAR_API === "true";

function Productos() {
  const {
    agregarProducto,
    cargando: carritoCargando,
    procesando: carritoProcesando,
    errorCarga,
  } = useCart();

  const carritoOcupado = Boolean(
    carritoCargando || carritoProcesando || errorCarga
  );

  // Leer la categoría seleccionada desde Home.
  const [searchParams, setSearchParams] = useSearchParams();

  const categoria = searchParams.get("categoria") || "Todas";

  const [productos, setProductos] = useState(
    USAR_API ? [] : productosDemo
  );

  const busqueda = searchParams.get("busqueda") || "";

  function cambiarBusqueda(valor) {
    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      if (valor) {
        parametros.set("busqueda", valor);
      } else {
        parametros.delete("busqueda");
      }

      return parametros;
    }, { replace: true });
  }

  const [categorias, setCategorias] = useState([
    "Todas",
    ...new Set(
      productosDemo.map((producto) => producto.categoria)
        .filter(Boolean)
    ),
  ]);

  const [cargando, setCargando] = useState(USAR_API);
  const [error, setError] = useState("");
  const vistaCatalogoRegistrada = useRef(false);

  // Cargar catálogo real cuando Backend esté disponible.
  useEffect(() => {
    if (!USAR_API) return;

    let activo = true;

    async function cargarCatalogo() {
      try {
        const [respuestaProductos, respuestaCategorias] =
          await Promise.all([
            obtenerProductos(),
            obtenerCategorias(),
          ]);

        if (!activo) return;

        if (
          !Array.isArray(respuestaProductos?.items) ||
          !Array.isArray(respuestaCategorias)
        ) {
          throw new Error("Formato de respuesta incorrecto");
        }

        const productosAdaptados = adaptarProductos(
          respuestaProductos.items,
          respuestaCategorias
        );

        setProductos(productosAdaptados);

        setCategorias([
          "Todas",
          ...new Set(
            respuestaCategorias.map((cat) => cat.name)
          ),
        ]);
      } catch (err) {
        if (activo) {
          setError(
            err.message || "No se pudo cargar el catálogo"
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarCatalogo();

    return () => {
      activo = false;
    };
  }, []);

  // Registrar una vista por entrada al catalogo.
  useEffect(() => {
    if (cargando || error || vistaCatalogoRegistrada.current) {
      return;
    }

    vistaCatalogoRegistrada.current = true;

    const parametros = {
      list_name: "Catalogo general",
    };

    if (categoria !== "Todas" && categorias.includes(categoria)) {
      parametros.item_category = categoria;
    }

    registrarEvento("view_item_list", parametros);
  }, [cargando, error, categoria, categorias]);

  // Cambiar la categoría y actualizar la URL.
  const cambiarCategoria = (nuevaCategoria) => {
    if (nuevaCategoria === categoria) return;

    if (
      nuevaCategoria !== "Todas" &&
      categorias.includes(nuevaCategoria)
    ) {
      registrarEvento("filter_applied", {
        filter_type: "categoria",
        filter_value: nuevaCategoria,
      });
    }

    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      if (nuevaCategoria === "Todas") {
        parametros.delete("categoria");
      } else {
        parametros.set("categoria", nuevaCategoria);
      }

      return parametros;
    });
  };

  // Incluir la categoría recibida desde Home
  // aunque todavía no tenga productos de demostración.
  const opcionesCategoria = [
    ...new Set(["Todas", ...categorias, categoria]),
  ];

  // Filtrar por categoría y búsqueda.
  const productosFiltrados = productos.filter((producto) => {
    const coincideCategoria =
      categoria === "Todas" ||
      producto.categoria === categoria;

    const coincideBusqueda = producto.nombre
      .toLowerCase()
      .includes(busqueda.trim().toLowerCase());

    return coincideCategoria && coincideBusqueda;
  });

  const handleAgregarCarrito = (producto) => {
    agregarProducto(producto);
  };

  return (
    <section className="productos">
      <h2>Catálogo de productos</h2>

      <p>
        Explorá productos para trabajar, estudiar y disfrutar.
      </p>

      <div className="buscador">
        <label htmlFor="buscar-producto">
          Buscar productos
        </label>

        <input
          id="buscar-producto"
          type="search"
          placeholder="¿Qué producto estás buscando?"
          value={busqueda}
          onChange={(e) => cambiarBusqueda(e.target.value)}
        />
      </div>

      <div className="filtros">
        <label htmlFor="categoria">
          Filtrar por categoría:
        </label>

        <select
          id="categoria"
          value={categoria}
          onChange={(e) => cambiarCategoria(e.target.value)}
        >
          {opcionesCategoria.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {cargando ? (
        <p role="status">Cargando productos...</p>
      ) : error ? (
        <p role="alert" className="sin-resultados">
          Error: {error}
        </p>
      ) : productosFiltrados.length === 0 ? (
        <p className="sin-resultados" role="status">
          No se encontraron productos con los filtros
          seleccionados.
        </p>
      ) : (
        <div className="productos-grid">
          {productosFiltrados.map((producto) => (
            <ProductCard
              key={producto.id}
              producto={producto}
              onAgregarCarrito={handleAgregarCarrito}
              bloqueado={carritoOcupado}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Productos;
