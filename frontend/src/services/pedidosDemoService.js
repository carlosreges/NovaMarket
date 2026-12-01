const STORAGE_KEY = "novamarket-pedidos-demo";

export function listarPedidosDemo() {
    const guardados = localStorage.getItem(STORAGE_KEY);

    if (!guardados) return [];

    const pedidos = JSON.parse(guardados);

    if (!Array.isArray(pedidos)) {
        throw new Error("El historial de pedidos no es válido.");
    }

    return pedidos;
}

export function crearPedidoDemo({ carrito }) {
    if (!Array.isArray(carrito) || carrito.length === 0) {
        throw new Error("El carrito está vacío.");
    }

    const items = carrito.map((producto) => {
        const precio = Number(producto.precio);
        const cantidad = Number(producto.cantidad);
        const stock = Number(producto.stock);

        if (!Number.isFinite(precio) ||
            precio < 0 ||
            !Number.isInteger(cantidad) ||
            cantidad < 1 ||
            !Number.isFinite(stock) ||
            cantidad > stock
        ) {
            throw new Error("Hay productos con datos o stock inválidos.");
        }

        return {
            product_id: producto.id,
            codigo: producto.codigo || String(producto.id),
            nombre: producto.nombre,
            precio_unitario: precio,
            cantidad,
            subtotal: precio * cantidad,
        };
    });

    const id = crypto.randomUUID();

    const total = items.reduce(
        (acumulado, item) => acumulado + item.subtotal,
        0
    );

    const pedido = {
        id,
        tracking_code: `DEMO-${id.slice(0, 8).toUpperCase()}`,
        fecha: new Date().toISOString(),
        status: "CONFIRMADO",
        cliente: {
            name: "Invitado demo",
        },
        items,
        total,
        currency: "ARS",
        demo: true,
    };

    const pedidos = listarPedidosDemo();

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([pedido, ...pedidos])
    );

    return pedido;
}