import { apiRequest } from "./api";
import { datosImagenProducto } from "../utils/imagenesProductos";

function adaptarItem(item) {
  return {
    id: Number(item.product_id),
    itemId: item.id,
    nombre: item.product_name,
    precio: Number(item.price),
    stock: Number(item.stock),
    cantidad: Number(item.quantity),
    codigo: item.product_code || undefined,
    ...datosImagenProducto(item.product_code, item.image_url),
  };
}

export async function listarCarrito(token, signal) {
  const respuesta = await apiRequest("/api/cart/items", {
    token,
    signal,
  });

  if (!Array.isArray(respuesta.data.items)) {
    throw new Error("Respuesta de carrito invalida.");
  }

  return {
    id: respuesta.data.cart.id,
    items: respuesta.data.items.map(adaptarItem),
    total: Number(respuesta.data.total),
  };
}

export async function agregarItem(token, productId, quantity = 1) {
  return apiRequest("/api/cart/items", {
    method: "POST",
    token,
    body: JSON.stringify({
      productId: Number(productId),
      quantity: Number(quantity),
    }),
  });
}

export async function actualizarItem(token, productId, quantity) {
  return apiRequest(
    "/api/cart/items/" + productId,
    {
      method: "PUT",
      token,
      body: JSON.stringify({
        quantity: Number(quantity),
      }),
    }
  );
}

export async function eliminarItem(token, productId) {
  return apiRequest(
    "/api/cart/items/" + productId,
    {
      method: "DELETE",
      token,
    }
  );
}

export async function vaciarCarritoServidor(token) {
  return apiRequest("/api/cart", {
    method: "DELETE",
    token,
  });
}
