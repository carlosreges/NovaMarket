import { apiRequest } from "./api";

export const AUTH_HABILITADA =
  import.meta.env.VITE_USAR_API === "true";

async function autenticar(endpoint, datos) {
  if (!AUTH_HABILITADA) {
    throw new Error(
      "La autenticación no está disponible en el modo demo."
    );
  }

  const respuesta = await apiRequest(endpoint, {
    method: "POST",
    body: JSON.stringify(datos),
  });

  const { user, token } = respuesta.data;

  if (!user || !token) {
    throw new Error("Respuesta de autenticación inválida.");
  }

  return {
    usuario: {
      id: user.id,
      nombre: user.name,
      email: user.email,
      rol: user.role,
    },
    token,
  };
}

export function iniciarSesion(email, password) {
  return autenticar("/api/auth/login", {
    email: email.trim(),
    password,
  });
}

export function registrarUsuario(datos) {
  return autenticar("/api/auth/register", {
    name: datos.name.trim(),
    email: datos.email.trim(),
    password: datos.password,
    gender: datos.gender,
    birth_date: datos.birth_date,
    province: datos.province,
  });
}

export async function recuperarSesion(token, signal) {
  const respuesta = await apiRequest("/api/auth/me", {
    token,
    signal,
  });

  const user = respuesta.data.user;

  if (!user || !["admin", "customer"].includes(user.role)) {
    throw new Error("Respuesta de usuario invalida.");
  }

  return {
    usuario: {
      id: user.id,
      nombre: user.name,
      email: user.email,
      rol: user.role,
    },
    token,
  };
}
