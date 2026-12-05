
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

function normalizarFiltro(valor) {
  return String(valor ?? "").trim().toLowerCase();
}

function obtenerOpciones(productos, campo, seleccionado) {
  const opciones = new Map();

  for (const producto of productos) {
    const etiqueta = String(producto[campo] ?? "").trim();
    const valor = normalizarFiltro(etiqueta);

    if (valor && !opciones.has(valor)) {
      opciones.set(valor, etiqueta);
    }
  }

  if (seleccionado && !opciones.has(seleccionado)) {
    opciones.set(seleccionado, seleccionado);
  }

  return [...opciones.entries()].sort(
    (a, b) => a[1].localeCompare(b[1], "es-AR")
  );
}

function leerPrecio(valor) {
  if (valor === null || valor.trim() === "") return "";

  const numero = Number(valor);

  return Number.isFinite(numero) && numero >= 0
    ? String(numero)
    : "";
}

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
  const marca = normalizarFiltro(searchParams.get("marca"));
  const color = normalizarFiltro(searchParams.get("color"));
  const precioMin = leerPrecio(searchParams.get("precioMin"));
  const precioMax = leerPrecio(searchParams.get("precioMax"));

  const ordenSolicitado = searchParams.get("orden");

  const orden = ["precio-asc", "precio-desc"].includes(ordenSolicitado)
    ? ordenSolicitado
    : "";

  const rangoInvalido =
    precioMin !== "" &&
    precioMax !== "" &&
    Number(precioMin) > Number(precioMax);

  function cambiarFiltro(campo, valor, reemplazarHistorial = false) {
    const filtroRegistrable =
      campo === "marca" || campo === "color";

    if (filtroRegistrable) {
      const valorActual = campo === "marca" ? marca : color;

      if (valor === valorActual) return;

      const valorValido = productos.some(
        producto => normalizarFiltro(producto[campo]) === valor
      );

      if (valor && valorValido && !cargando && !error) {
        registrarEvento("filter_applied", {
          filter_type: campo,
          filter_value: valor,
        });
      }
    }

    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      if (valor) {
        parametros.set(campo, valor);
      } else {
        parametros.delete(campo);
      }

      return parametros;
    }, { replace: reemplazarHistorial });
  }


  const rangoInicioEdicion = useRef(null);

  function iniciarEdicionPrecio() {
    if (rangoInicioEdicion.current === null) {
      rangoInicioEdicion.current =
        precioMin + "|" + precioMax;
    }
  }

  function finalizarEdicionPrecio(e) {
    const siguiente = e.relatedTarget?.id;

    if (
      siguiente === "precio-min" ||
      siguiente === "precio-max"
    ) return;

    const anterior = rangoInicioEdicion.current;
    rangoInicioEdicion.current = null;

    const actual = precioMin + "|" + precioMax;

    if (
      anterior === null ||
      anterior === actual ||
      rangoInvalido ||
      cargando ||
      error ||
      (precioMin === "" && precioMax === "")
    ) return;

    registrarEvento("filter_applied", {
      filter_type: "precio",
      filter_value:
        (precioMin || "sin-minimo") + " - " +
        (precioMax || "sin-maximo"),
      ...(precioMin !== "" && {
        price_min: Number(precioMin),
      }),
      ...(precioMax !== "" && {
        price_max: Number(precioMax),
      }),
      currency: "ARS",
    });
  }

  function limpiarFiltros() {
    setSearchParams((anteriores) => {
      const parametros = new URLSearchParams(anteriores);

      ["categoria", "marca", "color", "busqueda", "precioMin", "precioMax", "orden"].forEach(
        campo => parametros.delete(campo)
      );

      return parametros;
    });
  }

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

  const marcas = obtenerOpciones(productos, "marca", marca);
  const colores = obtenerOpciones(productos, "color", color);

  // Combinar búsqueda, categoría, marca y color.
  const productosFiltrados = productos.filter((producto) => {
    const coincideCategoria =
      categoria === "Todas" ||
      producto.categoria === categoria;

    const coincideBusqueda = producto.nombre
      .toLowerCase()
      .includes(busqueda.trim().toLowerCase());

    const coincideMarca =
      !marca || normalizarFiltro(producto.marca) === marca;

    const coincideColor =
      !color || normalizarFiltro(producto.color) === color;

    const precio = Number(producto.precio);

    const coincidePrecio =
      Number.isFinite(precio) &&
      (precioMin === "" || precio >= Number(precioMin)) &&
      (precioMax === "" || precio <= Number(precioMax));

    return coincideCategoria &&
      coincideBusqueda &&
      coincideMarca &&
      coincideColor &&
      coincidePrecio;
  });

  if (orden === "precio-asc") {
    productosFiltrados.sort(
      (a, b) => Number(a.precio) - Number(b.precio)
    );
  }

  if (orden === "precio-desc") {
    productosFiltrados.sort(
      (a, b) => Number(b.precio) - Number(a.precio)
    );
  }

  const handleAgregarCarrito = (producto) => {
    agregarProducto(producto);
  };

  return (
    <section className="productos">
      <h1>Catálogo de productos</h1>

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

      <div className="filtros-avanzados">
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

        <div className="filtros">
          <label htmlFor="filtro-marca">Marca:</label>

          <select
            id="filtro-marca"
            value={marca}
            onChange={e => cambiarFiltro("marca", e.target.value)}
          >
            <option value="">Todas las marcas</option>
            {marcas.map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="filtros">
          <label htmlFor="filtro-color">Color:</label>

          <select
            id="filtro-color"
            value={color}
            onChange={e => cambiarFiltro("color", e.target.value)}
          >
            <option value="">Todos los colores</option>
            {colores.map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="filtros">
          <label htmlFor="precio-min">
            Precio mínimo ($)
          </label>

          <input
            id="precio-min"
            type="number"
            min="0"
            step="any"
            placeholder="Sin mínimo"
            value={precioMin}
            aria-invalid={rangoInvalido}
            onFocus={iniciarEdicionPrecio}
            onBlur={finalizarEdicionPrecio}
            onKeyDown={e => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onChange={e =>
              cambiarFiltro("precioMin", leerPrecio(e.target.value), true)
            }
          />
        </div>

        <div className="filtros">
          <label htmlFor="precio-max">
            Precio máximo ($)
          </label>

          <input
            id="precio-max"
            type="number"
            min="0"
            step="any"
            placeholder="Sin máximo"
            value={precioMax}
            aria-invalid={rangoInvalido}
            onFocus={iniciarEdicionPrecio}
            onBlur={finalizarEdicionPrecio}
            onKeyDown={e => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onChange={e =>
              cambiarFiltro("precioMax", leerPrecio(e.target.value), true)
            }
          />
        </div>

        <div className="filtros">
          <label htmlFor="orden-productos">
            Ordenar por:
          </label>

          <select
            id="orden-productos"
            value={orden}
            onChange={e => cambiarFiltro("orden", e.target.value)}
          >
            <option value="">Predeterminado</option>
            <option value="precio-asc">Menor precio</option>
            <option value="precio-desc">Mayor precio</option>
          </select>
        </div>
      </div>

      {(categoria !== "Todas" || marca || color || busqueda ||
        precioMin !== "" || precioMax !== "" || orden) && (
        <button
          type="button"
          className="limpiar-filtros"
          onClick={limpiarFiltros}
        >
          Limpiar búsqueda y filtros
        </button>
      )}

      {cargando ? (
        <p role="status">Cargando productos...</p>
      ) : error ? (
        <p role="alert" className="sin-resultados">
          Error: {error}
        </p>
      ) : rangoInvalido ? (
        <p className="sin-resultados" role="alert">
          El precio mínimo no puede superar al máximo.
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
