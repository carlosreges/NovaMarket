-- Esquema de base de datos NovaMarket E-commerce MVP
-- Alineado con el documento "Esquema backend + KPIs"
-- Ejecutar en PostgreSQL: psql -U postgres -d novamarket -f src/config/schema.sql

-- Tabla de categorías
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de usuarios (con campos demográficos para KPIs)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  gender VARCHAR(20),
  birth_date DATE,
  province VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de carritos (para tasa de abandono - KPI)
CREATE TABLE IF NOT EXISTS carts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'abandoned', 'converted')),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de productos (con campos de matriz de producto para KPIs)
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  color VARCHAR(50),
  brand VARCHAR(100),
  image_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de ítems de carrito
CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id INTEGER REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

-- Tabla de órdenes (con campos de ventas para KPIs)
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
  total DECIMAL(10, 2) NOT NULL CHECK (total >= 0),
  discount DECIMAL(10, 2) DEFAULT 0 CHECK (discount >= 0),
  payment_method VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de ítems de orden
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0)
);

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Identificadores comerciales y precios del catálogo
ALTER TABLE products
ADD COLUMN IF NOT EXISTS code VARCHAR(30);

ALTER TABLE products
ADD COLUMN IF NOT EXISTS regular_price DECIMAL(10, 2);

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_code
ON products(code);

-- Garantizar un único carrito activo por usuario
CREATE UNIQUE INDEX IF NOT EXISTS idx_carts_active_user
ON carts (user_id)
WHERE status = 'active';

-- Evitar productos duplicados dentro de un carrito
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique_product
ON cart_items (cart_id, product_id);

-- Control de inventario asociado a los pedidos
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT false;
-- Validar precios regulares y promocionales.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_products_regular_price'
        AND conrelid = 'products'::regclass
    ) THEN
        ALTER TABLE products
        ADD CONSTRAINT chk_products_regular_price
        CHECK (
            regular_price IS NULL
            OR (
                regular_price >= 0
                AND regular_price >= price
            )
        );
    END IF;
END;
$$;
-- Prevencion de pedidos duplicados.
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS idempotency_key UUID;

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS request_hash VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key
ON orders (idempotency_key);
