
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/useCart";
import { registrarEvento } from "../services/trackingService";
import { crearPedidoDemo } from "../services/pedidosDemoService";
import { crearPedidoInvitado } from "../services/checkoutService";

const USAR_API = import.meta.env.VITE_USAR_API === "true";

function Checkout() {
  const { carrito, total, vaciarCarrito } = useCart();
  const navigate = useNavigate();

  const [cliente, setCliente] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [datosValidados, setDatosValidados] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const eventoRegistrado = useRef(false);
  const pedidoEnProceso = useRef(false);

  // Tracking de inicio del checkout.
  useEffect(() => {
    if (eventoRegistrado.current || carrito.length === 0) {
      return;
    }

    eventoRegistrado.current = true;

    registrarEvento("begin_checkout", {
      value: Number(total),
      currency: "ARS",
      items: carrito.map((producto) => ({
        item_id: producto.codigo || String(producto.id),
        item_name: producto.nombre,
        price: Number(producto.precio),
        quantity: Number(producto.cantidad),
      })),
    });
  }, [carrito, total]);

  const formatoPrecio = (precio) =>
    Number(precio).toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
    });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setCliente((anterior) => ({
      ...anterior,
      [name]: value,
    }));

    setErrores((anterior) => ({
      ...anterior,
      [name]: "",
    }));

    setErrorGeneral("");
    setDatosValidados(false);
  };

  const validarFormulario = () => {
    const nuevosErrores = {};

    const nombre = cliente.name.trim();
    const email = cliente.email.trim();
    const telefono = cliente.phone.trim();

    if (!nombre) {
      nuevosErrores.name = "Ingresá tu nombre completo.";
    } else if (nombre.length < 3) {
      nuevosErrores.name =
        "El nombre debe tener al menos 3 caracteres.";
    }

    if (!email) {
      nuevosErrores.email = "Ingresá tu correo electrónico.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nuevosErrores.email =
        "Ingresá un correo electrónico válido.";
    }

    if (telefono) {
      const digitos = telefono.replace(/\D/g, "");
      const caracteresValidos = /^[+\d\s()-]+$/.test(telefono);

      if (
        !caracteresValidos ||
        digitos.length < 7 ||
        digitos.length > 15
      ) {
        nuevosErrores.phone =
          "Ingresá un teléfono válido de 7 a 15 dígitos.";
      }
    }

    setErrores(nuevosErrores);

    return Object.keys(nuevosErrores).length === 0;
  };

  const validarCarrito = () => {
    if (carrito.length === 0) {
      setErrorGeneral(
        "No podés continuar con el carrito vacío."
      );
      return false;
    }

    const stockInsuficiente = carrito.some((producto) => {
      const stock = Number(producto.stock);
      const cantidad = Number(producto.cantidad);

      return (
        !Number.isFinite(stock) ||
        !Number.isInteger(cantidad) ||
        stock <= 0 ||
        cantidad > stock ||
        cantidad < 1
      );
    });

    if (stockInsuficiente) {
      setErrorGeneral(
        "Uno o más productos no tienen stock suficiente."
      );
      return false;
    }

    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setErrorGeneral("");
    setDatosValidados(false);

    if (!validarCarrito()) return;
    if (!validarFormulario()) return;

    setDatosValidados(true);
  };

  const confirmarPedido = async () => {
    if (!datosValidados || pedidoEnProceso.current) {
      return;
    }

    setErrorGeneral("");

    if (!validarCarrito()) return;
    if (!validarFormulario()) return;

    pedidoEnProceso.current = true;
    setProcesando(true);

    let claveStorage;

    try {
      let pedido;

      if (USAR_API) {
        const items = carrito.map((producto) => ({
          product_id: Number(producto.id),
          quantity: Number(producto.cantidad),
        })).sort((a, b) => a.product_id - b.product_id);

        claveStorage =
          "novamarket-checkout:" + JSON.stringify(items);

        let idempotencyKey =
          sessionStorage.getItem(claveStorage);

        if (!idempotencyKey) {
          idempotencyKey = crypto.randomUUID();

          sessionStorage.setItem(
            claveStorage,
            idempotencyKey
          );
        }

        pedido = await crearPedidoInvitado({
          carrito,
          idempotencyKey,
        });

        if (pedido.status === "cancelled") {
          sessionStorage.removeItem(claveStorage);
          setDatosValidados(false);

          throw new Error(
            "El pedido anterior fue cancelado. Volvé a validar los datos para iniciar otro."
          );
        }
      } else {
        pedido = crearPedidoDemo({ carrito });
      }

      vaciarCarrito();

      if (claveStorage) {
        sessionStorage.removeItem(claveStorage);
      }

      navigate("/confirmacion", {
        state: { pedido },
        replace: true,
      });

    } catch (error) {
      setErrorGeneral(
        error.message || "No se pudo confirmar el pedido."
      );

      pedidoEnProceso.current = false;
      setProcesando(false);
    }
  };

  return (
    <section className="checkout">
      <h1>Checkout como invitado</h1>

      <p>
        Esta compra es simulada. No se realizará
        ningún cobro real.
      </p>

      {carrito.length === 0 ? (
        <div>
          <p>Tu carrito está vacío.</p>

          <Link to="/productos">
            Volver al catálogo
          </Link>
        </div>
      ) : (
        <>
          <h2>Paso 1 — Resumen del pedido</h2>

          {carrito.map((producto) => (
            <article key={producto.id}>
              <p>
                {producto.nombre} — Cantidad:{" "}
                {producto.cantidad}
              </p>

              <p>
                Subtotal estimado:{" "}
                {formatoPrecio(
                  producto.precio * producto.cantidad
                )}
              </p>
            </article>
          ))}

          <h2>
            Total estimado: {formatoPrecio(total)}
          </h2>

          <p>
            Los precios y el stock deberán ser
            validados por el Backend antes de
            realizar pedidos reales.
          </p>

          <h2>Paso 2 — Datos del cliente</h2>

          <p>
            Utilizá datos ficticios para esta demostración.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="name">
                Nombre completo *
              </label>

              <input
                id="name"
                name="name"
                type="text"
                value={cliente.name}
                onChange={handleChange}
                disabled={procesando}
                placeholder="Ej.: Ana Pérez"
                autoComplete="name"
                required
                aria-invalid={Boolean(errores.name)}
                aria-describedby={
                  errores.name ? "name-error" : undefined
                }
              />

              {errores.name && (
                <p
                  id="name-error"
                  className="mensaje-error"
                  role="alert"
                >
                  {errores.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email">
                Correo electrónico *
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={cliente.email}
                onChange={handleChange}
                disabled={procesando}
                placeholder="ejemplo@correo.com"
                autoComplete="email"
                required
                aria-invalid={Boolean(errores.email)}
                aria-describedby={
                  errores.email ? "email-error" : undefined
                }
              />

              {errores.email && (
                <p
                  id="email-error"
                  className="mensaje-error"
                  role="alert"
                >
                  {errores.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone">
                Teléfono (opcional)
              </label>

              <input
                id="phone"
                name="phone"
                type="tel"
                value={cliente.phone}
                onChange={handleChange}
                disabled={procesando}
                placeholder="Ej.: 11 1234-5678"
                autoComplete="tel"
                aria-invalid={Boolean(errores.phone)}
                aria-describedby={
                  errores.phone ? "phone-error" : undefined
                }
              />

              {errores.phone && (
                <p
                  id="phone-error"
                  className="mensaje-error"
                  role="alert"
                >
                  {errores.phone}
                </p>
              )}
            </div>

            <p>* Campos obligatorios</p>

            <button type="submit" disabled={procesando}>
              Validar datos
            </button>
          </form>

          {errorGeneral && (
            <p role="alert" className="mensaje-error">
              {errorGeneral}
            </p>
          )}

          {datosValidados && (
            <div className="checkout-confirmacion">
              <h2>Paso 3 — Confirmar pedido</h2>

              <p role="status">
                Datos validados correctamente.
                Ya podés confirmar tu pedido simulado.
              </p>

              <p>
                Total: {formatoPrecio(total)}
              </p>

              <button
                type="button"
                onClick={confirmarPedido}
                disabled={procesando}
                aria-busy={procesando}
              >
                {procesando ? "Procesando pedido..." : "Confirmar pedido simulado"}
              </button>

              <p>
                No se realizará ningún cobro real.
              </p>
            </div>
          )}

          <Link to="/carrito">
            Volver al carrito
          </Link>
        </>
      )}
    </section>
  );
}

export default Checkout;
