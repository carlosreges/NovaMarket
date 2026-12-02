import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import "./Login.css";

const provincias = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

function Register() {
  const { register, authHabilitada, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mensaje, setMensaje] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const fecha = new Date();
  const hoy = [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("-");

  async function handleSubmit(event) {
    event.preventDefault();

    if (procesando || !authHabilitada || isAuthenticated) {
      return;
    }

    setMensaje("");

    const datos = Object.fromEntries(
      new FormData(event.currentTarget)
    );

    if (datos.name.trim().length < 3) {
      setMensaje("Ingresá un nombre válido.");
      return;
    }

    if (datos.password.length < 6) {
      setMensaje("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (new TextEncoder().encode(datos.password).length > 72) {
      setMensaje("La contraseña es demasiado larga.");
      return;
    }

    if (datos.password !== datos.confirmPassword) {
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    if (!datos.birth_date || datos.birth_date > hoy) {
      setMensaje("Ingresá una fecha de nacimiento válida.");
      return;
    }

    setProcesando(true);

    try {
      await register(datos);
      navigate("/productos", { replace: true });
    } catch (error) {
      setMensaje(
        error instanceof TypeError
          ? "No pudimos conectar con el servidor. Intentá nuevamente."
          : error.message
      );
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section
      className="login-page"
      aria-labelledby="registro-titulo"
    >
      <div className="login-card register-card">
        <div className="login-card__encabezado">
          <h1 id="registro-titulo">Creá tu cuenta</h1>
          <p>Sumate a NovaMarket y descubrí nuestros productos.</p>
        </div>

        {isAuthenticated ? (
          <div className="login-card__pie">
            <p>Ya tenés una sesión iniciada.</p>
            <Link to="/productos">Explorar productos</Link>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>

            <fieldset disabled={procesando || !authHabilitada}
              className="register-fields">

              <label htmlFor="registro-nombre">Nombre completo</label>
              <input
                id="registro-nombre"
                name="name"
                autoComplete="name"
                placeholder="Nombre y apellido"
                minLength={3}
                maxLength={100}
                required
              />

              <label htmlFor="registro-email">Correo electrónico</label>
              <input
                id="registro-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tuemail@ejemplo.com"
                maxLength={255}
                required
              />

              <label htmlFor="registro-genero">Género</label>
              <select id="registro-genero" name="gender" required>
                <option value="">Seleccioná una opción</option>
                <option value="Femenino">Femenino</option>
                <option value="Masculino">Masculino</option>
                <option value="No binario">No binario</option>
                <option value="Otro">Otro</option>
                <option value="No responde">Prefiero no responder</option>
              </select>

              <label htmlFor="registro-nacimiento">
                Fecha de nacimiento
              </label>
              <input
                id="registro-nacimiento"
                name="birth_date"
                type="date"
                autoComplete="bday"
                max={hoy}
                required
              />

              <label htmlFor="registro-provincia">Provincia</label>
              <select id="registro-provincia" name="province" required>
                <option value="">Seleccioná tu provincia</option>
                {provincias.map((provincia) => (
                  <option key={provincia} value={provincia}>
                    {provincia}
                  </option>
                ))}
              </select>

              <label htmlFor="registro-password">Contraseña</label>
              <div className="login-password">
                <input
                  id="registro-password"
                  name="password"
                  type={mostrarPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  maxLength={72}
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                >
                  {mostrarPassword ? "Ocultar" : "Mostrar"}
                </button>
              </div>

              <label htmlFor="registro-confirmar">
                Confirmar contraseña
              </label>
              <input
                id="registro-confirmar"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Repetí tu contraseña"
                minLength={6}
                maxLength={72}
                required
              />

              <button
                type="submit"
                className="login-submit"
                aria-busy={procesando}
              >
                {procesando ? "Creando cuenta..." : "Crear cuenta"}
              </button>
            </fieldset>

            {!authHabilitada && (
              <p className="login-mensaje" role="status">
                El registro no está disponible en el modo demo.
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
          <p>¿Ya tenés una cuenta?</p>
          <Link to="/login">Iniciar sesión</Link>
          <Link to="/productos">Seguir explorando productos</Link>
        </div>
      </div>
    </section>
  );
}

export default Register;
