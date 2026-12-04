// Catálogo V3 de Data.
// Pendiente de aprobación e integración.
// Identificadores exclusivos para la versión DEMO.

const categorias = [
  "Cables y conectividad",
  "Audio y sonido",
  "Computación y Componentes",
  "Muebles y ergonomía",
];

const filas = [
  ["C_01", "Cable HDMI 2.1 (8K, 2 metros)", 0, "OFFICE,ESTUDIO,GAMING", "Ugreen", 15000, 50, "Negro"],
  ["C_02", "Hub USB-C Multipuerto (7 en 1)", 0, "OFFICE,ESTUDIO", "Baseus", 45000, 30, "Gris"],
  ["C_03", "Cargador Rápido GaN 65W", 0, "OFFICE,ESTUDIO,GAMING", "Anker", 35000, 40, "Blanco"],
  ["C_04", "Adaptador Wi-Fi USB Dual Band", 0, "OFFICE,ESTUDIO", "TP-Link", 20000, 25, "Negro"],
  ["C_05", "Repetidor de Señal Wi-Fi", 0, "OFFICE,ESTUDIO", "Mercusys", 28000, 20, "Blanco"],

  ["A_01", "Auriculares Inalámbricos (Over-ear)", 1, "OFFICE,ESTUDIO,GAMING", "Sony", 180000, 15, "Negro"],
  ["A_02", "Auriculares In-ear TWS Deportivos", 1, "OFFICE,GAMING", "JBL", 60000, 35, "Rojo"],
  ["A_03", "Parlante Bluetooth Portátil", 1, "ESTUDIO,GAMING", "Marshall", 120000, 12, "Negro"],
  ["A_04", "Barra de Sonido para PC (Soundbar)", 1, "OFFICE,GAMING", "Logitech", 85000, 18, "Gris"],
  ["A_05", "Micrófono Condensador USB", 1, "ESTUDIO,GAMING", "HyperX", 95000, 10, "Blanco"],

  ["Co_01", 'Monitor 27" 4K UHD', 2, "OFFICE,ESTUDIO,GAMING", "Samsung", 320000, 10, "Negro"],
  ["Co_02", "Teclado Mecánico Inalámbrico (TKL)", 2, "OFFICE,ESTUDIO,GAMING", "Redragon", 75000, 20, "Negro"],
  ["Co_03", "Mouse Ergonómico Inalámbrico", 2, "OFFICE,ESTUDIO,GAMING", "Logitech", 28000, 50, "Grafito"],
  ["Co_04", "Cámara Web Full HD 1080p", 2, "OFFICE,ESTUDIO", "Logitech", 55000, 15, "Negro"],
  ["Co_05", "Tablet Samsung Galaxy Tab A11 64GB", 2, "OFFICE,ESTUDIO", "Samsung", 380000, 15, "Gris"],

  ["M_01", "Silla Ergonómica con Soporte Lumbar", 3, "OFFICE,ESTUDIO,GAMING", "Erasmo", 280000, 8, "Negro"],
  ["M_02", "Escritorio Eléctrico Ajustable", 3, "OFFICE,ESTUDIO,GAMING", "Baseus", 350000, 5, "Blanco"],
  ["M_03", "Brazo Articulado para Monitor", 3, "OFFICE,ESTUDIO,GAMING", "Vesa", 45000, 25, "Negro"],
  ["M_04", "Soporte Elevador para Notebook", 3, "OFFICE,ESTUDIO", "Ugreen", 30000, 30, "Plata"],
  ["M_05", "Apoya Muñecas Ergonómico", 3, "OFFICE,ESTUDIO,GAMING", "Deluxe", 12000, 60, "Negro"],
];

export const productosV3 = filas.map(
  ([codigo, nombre, categoria, usos, marca, precio, stock, color]) => ({
    id: "v3-" + codigo,
    codigo,
    nombre,
    categoria: categorias[categoria],
    usos: usos.split(","),
    marca,
    precio,
    stock,
    color,
    descripcion: marca + " · Color: " + color,
    imagen: "",
    imagenIlustrativa: false,
  })
);
