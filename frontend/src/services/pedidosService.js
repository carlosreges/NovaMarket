import { apiRequest } from "./api";

export async function listarMisPedidos(token, signal) {
  const respuesta = await apiRequest("/api/orders", {
    token,
    signal,
  });

  if (!respuesta.data || !Array.isArray(respuesta.data.orders)) {
    throw new Error("Respuesta de pedidos invalida.");
  }

  return respuesta.data.orders;
}

export async function obtenerPedido(token, id, signal) {
  const respuesta = await apiRequest("/api/orders/" + id, {
    token,
    signal,
  });

  if (!respuesta.data || !respuesta.data.order) {
    throw new Error("No se encontro el pedido.");
  }

  return respuesta.data.order;
}
