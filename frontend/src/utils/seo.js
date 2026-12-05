const marca = "NovaMarket Argentina";

const rutas = {
  "/": {
    titulo: "Tecnología, periféricos y accesorios",
    descripcion: "Equipá tu espacio con tecnología de calidad. Encontrá monitores, periféricos, accesorios y mobiliario para trabajar, estudiar y jugar.",
    indexar: true,
  },
  "/productos": {
    titulo: "Catálogo de productos",
    descripcion: "Explorá productos de tecnología, periféricos y accesorios para trabajar, estudiar y jugar.",
    indexar: true,
  },
  "/carrito": {
    titulo: "Mi carrito",
  },
  "/checkout": {
    titulo: "Finalizar mi compra",
  },
  "/confirmacion": {
    titulo: "Confirmación del pedido",
  },
  "/login": {
    titulo: "Iniciar sesión",
  },
  "/registro": {
    titulo: "Crear cuenta",
  },
  "/mis-pedidos": {
    titulo: "Mis pedidos",
  },
  "/admin": {
    titulo: "Panel de administración",
  },
  "/admin/productos": {
    titulo: "Administración de productos",
  },
  "/admin/pedidos": {
    titulo: "Administración de pedidos",
  },
  "/acceso-denegado": {
    titulo: "Acceso denegado",
  },
};

function actualizarMeta(nombre, contenido) {
  let meta = document.head.querySelector(
    'meta[name="' + nombre + '"]'
  );

  if (!meta) {
    meta = document.createElement("meta");
    meta.name = nombre;
    document.head.appendChild(meta);
  }

  meta.content = contenido;
}

export function actualizarSeo({
  titulo,
  descripcion = "",
  indexar = false,
}) {
  document.title = titulo + " | " + marca;

  actualizarMeta(
    "description",
    descripcion || titulo + " en NovaMarket Argentina."
  );

  actualizarMeta(
    "robots",
    indexar ? "index, follow" : "noindex, nofollow"
  );
}

export function actualizarSeoPorRuta(pathname) {
  const ruta =
    pathname.replace(/\/+$/, "").toLowerCase() || "/";

  // El detalle gestiona sus propios metadatos.
  if (ruta.startsWith("/productos/") && ruta.split("/").length === 3) return;

  const datos = Object.hasOwn(rutas, ruta)
    ? rutas[ruta]
    : { titulo: "Página no encontrada" };

  actualizarSeo(datos);
}
