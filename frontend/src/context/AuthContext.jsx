import { useState } from "react";
import { AuthContext } from "./authContextBase";

import {
  iniciarSesion,
  registrarUsuario,
  AUTH_HABILITADA,
} from "../services/authService";

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);

  const usuario = sesion ? sesion.usuario : null;
  const token = sesion ? sesion.token : null;

  async function login(email, password) {
    const nuevaSesion = await iniciarSesion(email, password);
    setSesion(nuevaSesion);
    return nuevaSesion.usuario;
  }

  async function register(datos) {
    const nuevaSesion = await registrarUsuario(datos);
    setSesion(nuevaSesion);
    return nuevaSesion.usuario;
  }

  function logout() {
    setSesion(null);
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        login,
        register,
        logout,
        authHabilitada: AUTH_HABILITADA,
        isAuthenticated: Boolean(usuario && token),
        isAdmin: Boolean(usuario && usuario.rol === "admin"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
