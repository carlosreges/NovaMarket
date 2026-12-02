import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import "./Login.css";

function Login() {
  const { login, authHabilitada, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [procesando, setProcesando] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (procesando || !authHabilitada || isAuthenticated) {
      return;
    }

    setMensaje("");

    if (!email.trim() || !password.trim()) {
      setMensaje("Completá todos los campos.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMensaje("Ingresá un correo electrónico válido.");
      return;
    }

    setProcesando(true);

    try {
      const usuario = await login(email, password);
      setPassword("");
      navigate(usuario.rol === "admin" ? "/admin" : "/productos", { replace: true });
    } catch (error) {
      setMensaje(
        error instanceof TypeError
          ? "No pudimos conectar con el servidor. Intentá nuevamente."
          : error.message
      );
    } finally {
      setProcesando(false);
    }
  };

  return (
    <section className="login-page" aria-labelledby="login-titulo">
      <div className="login-card">
        <div className="login-card__encabezado">
          <h1 id="login-titulo">Bienvenido a NovaMarket</h1>
          <p>Ingresá tus datos para acceder a tu cuenta.</p>
        </div>

        {isAuthenticated ? (
          <div className="login-card__pie">
            <p>Ya tenés una sesión iniciada.</p>
            <Link to="/productos">Explorar productos</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              placeholder="tuemail@ejemplo.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={procesando}
              required
            />

            <label htmlFor="login-password">Contraseña</label>

            <div className="login-password">
              <input
                id="login-password"
                type={mostrarPassword ? "text" : "password"}
                placeholder="Ingresá tu contraseña"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                disabled={procesando}
                required
              />

              <button
                type="button"
                onClick={() => setMostrarPassword(!mostrarPassword)}
                aria-label={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
              >
                {mostrarPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={procesando || !authHabilitada}
              aria-busy={procesando}
            >
              {procesando ? "Ingresando..." : "Ingresar"}
            </button>

            {!authHabilitada && (
              <p className="login-mensaje" role="status">
                El inicio de sesión no está disponible en el modo demo.
              </p>
            )}

            {mensaje && (
              <p className="login-mensaje" role="alert">
                {mensaje}
              </p>
            )}
          </form>
        )}

        <div className="login-card__pie">
          <p>¿Todavía no tenés una cuenta?</p>
          <Link to="/registro">Crear una cuenta</Link>
          <Link to="/productos">Seguir explorando productos</Link>
        </div>
      </div>
    </section>
  );
}

export default Login;
