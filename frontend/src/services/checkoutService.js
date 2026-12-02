import { apiRequest } from "./api";

export async function crearPedidoInvitado({
    carrito,
    idempotencyKey,
}) {
    if (!Array.isArray(carrito) || carrito.length === 0) {
        throw new Error("El carrito está vacío.");
    }

    if (!idempotencyKey) {
        throw new Error("Falta el identificador de la solicitud.");
    }

    const items = carrito.map((producto) => {
        const productId = Number(producto.id);
        const cantidad = Number(producto.cantidad);

        if (!Number.isInteger(productId) ||
            productId < 1 ||
            !Number.isInteger(cantidad) ||
            cantidad < 1
        ) {
            throw new Error("Hay productos o cantidades inválidas.");
        }

        return {
            product_id: productId,
            quantity: cantidad,
        };
    });

    const respuesta = await apiRequest("/api/checkout/guest", {
        method: "POST",
        body: JSON.stringify({
            items,
            payment_method: "simulado",
            idempotency_key: idempotencyKey,
        }),
    });

    const orden = respuesta.data ?.order;

    if (!respuesta.success || !orden ?.id) {
        throw new Error("No se recibió una confirmación válida.");
    }

    return {
        id: orden.id,
        fecha: orden.created_at,
        status: orden.status,
        total: Number(orden.total),
        currency: "ARS",
        demo: true,
        origen: "backend",
        replayed: respuesta.data.replayed === true,

        items: (orden.items || []).map((item) => ({
            product_id: item.product_id,
            nombre: item.product_name || "Producto",
            precio_unitario: Number(item.unit_price),
            cantidad: Number(item.quantity),
            subtotal: Number(item.unit_price) * Number(item.quantity),
        })),
    };
}
export async function crearPedidoAutenticado(token) {
  if (!token) {
    throw new Error("Debes iniciar sesion.");
  }

  const respuesta = await apiRequest("/api/checkout", {
    method: "POST",
    token,
    body: JSON.stringify({
      payment_method: "simulado",
    }),
  });

  const orden = respuesta.data && respuesta.data.order;

  if (!respuesta.success || !orden || !orden.id) {
    throw new Error("No se recibio una confirmacion valida.");
  }

  return {
    id: orden.id,
    fecha: orden.created_at,
    status: orden.status,
    total: Number(orden.total),
    currency: "ARS",
    demo: true,
    origen: "backend",
    autenticado: true,

    items: (orden.items || []).map((item) => ({
      product_id: item.product_id,
      nombre: item.product_name || "Producto",
      precio_unitario: Number(item.unit_price),
      cantidad: Number(item.quantity),
      subtotal:
        Number(item.unit_price) * Number(item.quantity),
    })),
  };
}
