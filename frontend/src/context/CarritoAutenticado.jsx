import { useEffect, useRef, useState } from "react";
import { CartContext } from "./cartContextBase";
import { useAuth } from "./useAuth";
import { registrarEvento } from "../services/trackingService";

import {
  listarCarrito,
  agregarItem,
  actualizarItem,
  eliminarItem,
  vaciarCarritoServidor,
} from "../services/cartService";

export function CarritoAutenticado({ children }) {
  const { token } = useAuth();

  const [carrito, setCarrito] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorOperacion, setErrorOperacion] = useState("");
  const [revision, setRevision] = useState(0);

  const bloqueo = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    listarCarrito(token, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;

        setCarrito(datos.items);
        setErrorCarga("");
        setCargando(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        setErrorCarga(
          error instanceof TypeError
            ? "No pudimos conectar con el servidor."
            : error.message
        );

        setCargando(false);
      });

    return () => controller.abort();
  }, [token, revision]);

  function solicitarRecarga() {
    setCargando(true);
    setErrorCarga("");
    setRevision((anterior) => anterior + 1);
  }

  function recargarCarrito() {
    if (bloqueo.current || cargando) return;

    setErrorOperacion("");
    solicitarRecarga();
  }

  async function operar(operacion, registrar) {
    if (bloqueo.current || cargando || errorCarga) {
      return false;
    }

    bloqueo.current = true;
    setProcesando(true);
    setErrorOperacion("");

    try {
      await operacion();

      if (registrar) registrar();

      return true;

    } catch (error) {
      setErrorOperacion(
        error instanceof TypeError
          ? "Error de conexion. Verifica el carrito antes de reintentar."
          : error.message
      );

      return false;

    } finally {
      solicitarRecarga();
      bloqueo.current = false;
      setProcesando(false);
    }
  }

  function agregarProducto(producto) {
    if (!producto || Number(producto.stock) <= 0) {
      return false;
    }

    return operar(
      () => agregarItem(token, producto.id, 1),
      () => registrarEvento("add_to_cart", {
        item_id: producto.codigo || String(producto.id),
        price: Number(producto.precio),
        quantity: 1,
        value: Number(producto.precio),
        currency: "ARS",
      })
    );
  }

  function actualizarCantidad(id, cantidad) {
    const numero = Number(cantidad);

    if (!Number.isInteger(numero) || numero < 1) {
      return false;
    }

    return operar(
      () => actualizarItem(token, id, numero)
    );
  }

  function eliminarProducto(id) {
    const producto = carrito.find(
      (item) => item.id === Number(id)
    );

    if (!producto) return false;

    return operar(
      () => eliminarItem(token, id),
      () => registrarEvento("remove_from_cart", {
        item_id: producto.codigo || String(producto.id),
        price: Number(producto.precio),
        quantity: Number(producto.cantidad),
        currency: "ARS",
      })
    );
  }

  function vaciarCarrito() {
    return operar(
      () => vaciarCarritoServidor(token)
    );
  }

  const total = carrito.reduce(
    (acumulado, item) =>
      acumulado + item.precio * item.cantidad,
    0
  );

  const cantidadTotal = carrito.reduce(
    (acumulado, item) =>
      acumulado + item.cantidad,
    0
  );

  return (
    <CartContext.Provider
      value={{
        carrito,
        agregarProducto,
        actualizarCantidad,
        eliminarProducto,
        vaciarCarrito,
        recargarCarrito,
        total,
        cantidadTotal,
        carritoAutenticado: true,
        cargando,
        procesando,
        errorCarga,
        errorOperacion,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
