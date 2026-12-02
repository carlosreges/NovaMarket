import { apiRequest } from "./api";

export async function listarProductosAdmin(token, signal) {
  const respuesta = await apiRequest("/api/admin/products", {
    token,
    signal,
  });

  if (!Array.isArray(respuesta.data.products)) {
    throw new Error("Respuesta de productos inválida.");
  }

  return respuesta.data.products;
}

export async function crearProductoAdmin(token, producto) {
  const respuesta = await apiRequest("/api/admin/products", {
    method: "POST",
    token,
    body: JSON.stringify(producto),
  });

  return respuesta.data.product;
}

export async function listarCategoriasAdmin(signal) {
  const respuesta = await apiRequest("/api/categories", {
    signal,
  });

  if (!Array.isArray(respuesta.data.categories)) {
    throw new Error("Respuesta de categorias invalida.");
  }

  return respuesta.data.categories;
}

export async function actualizarProductoAdmin(token, id, producto) {
  const respuesta = await apiRequest(
    "/api/admin/products/" + id,
    {
      method: "PUT",
      token,
      body: JSON.stringify(producto),
    }
  );

  return respuesta.data.product;
}

export async function desactivarProductoAdmin(token, id) {
  return apiRequest("/api/admin/products/" + id, {
    method: "DELETE",
    token,
  });
}

export async function reactivarProductoAdmin(token, id) {
  return actualizarProductoAdmin(token, id, {
    is_active: true,
  });
}
