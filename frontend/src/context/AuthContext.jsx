import { useEffect, useState } from "react";
import { AuthContext } from "./authContextBase";

import {
  iniciarSesion,
  registrarUsuario,
  recuperarSesion,
  AUTH_HABILITADA,
} from "../services/authService";

const CLAVE_TOKEN = "novamarket-auth-token";

function leerToken() {
  if (!AUTH_HABILITADA) return null;

  try {
    return sessionStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

function guardarToken(token) {
  try {
    sessionStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    console.warn("No se pudo conservar la sesion.");
  }
}

function eliminarToken() {
  try {
    sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    console.warn("Almacenamiento no disponible.");
  }
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [tokenPendiente, setTokenPendiente] = useState(leerToken);
  const [errorRestauracion, setErrorRestauracion] = useState("");
  const [revision, setRevision] = useState(0);

  const usuario = sesion ? sesion.usuario : null;
  const token = sesion ? sesion.token : null;

  useEffect(() => {
    if (!tokenPendiente) return;

    const controller = new AbortController();

    recuperarSesion(tokenPendiente, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setSesion(datos);
        setTokenPendiente(null);
        setErrorRestauracion("");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        if ([401, 403, 404].includes(error.status)) {
          eliminarToken();
          setSesion(null);
          setTokenPendiente(null);
          setErrorRestauracion("");
          return;
        }

        setErrorRestauracion(
          "No pudimos verificar tu sesion. Reintenta la conexion."
        );
      });

    return () => controller.abort();
  }, [tokenPendiente, revision]);

  async function login(email, password) {
    const nuevaSesion = await iniciarSesion(email, password);

    guardarToken(nuevaSesion.token);
    setSesion(nuevaSesion);

    return nuevaSesion.usuario;
  }

  async function register(datos) {
    const nuevaSesion = await registrarUsuario(datos);

    guardarToken(nuevaSesion.token);
    setSesion(nuevaSesion);

    return nuevaSesion.usuario;
  }

  function logout() {
    eliminarToken();
    setSesion(null);
    setTokenPendiente(null);
    setErrorRestauracion("");
  }

  function reintentar() {
    setErrorRestauracion("");
    setRevision((anterior) => anterior + 1);
  }

  if (tokenPendiente) {
    return (
      <section className="login-page">
        <div className="login-card">
          <div className="login-card__encabezado">
            <h1>NovaMarket</h1>

            {errorRestauracion ? (
              <p role="alert">{errorRestauracion}</p>
            ) : (
              <p role="status">Verificando tu sesión...</p>
            )}
          </div>

          {errorRestauracion && (
            <button
              type="button"
              className="login-submit"
              onClick={reintentar}
            >
              Reintentar conexión
            </button>
          )}

          <button
            type="button"
            className="login-submit"
            onClick={logout}
          >
            Cerrar sesión
          </button>
        </div>
      </section>
    );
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
