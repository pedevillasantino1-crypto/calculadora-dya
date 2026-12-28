-- Base de datos de MILA (SQLite). Los importes son pesos argentinos enteros.
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  description TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', extra_image TEXT NOT NULL DEFAULT '',
  is_new INTEGER NOT NULL DEFAULT 0, is_featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS product_variants (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color TEXT NOT NULL, stock INTEGER NOT NULL CHECK (stock >= 0), image TEXT NOT NULL, position INTEGER NOT NULL,
  PRIMARY KEY (product_id, color)
) STRICT;
CREATE TABLE IF NOT EXISTS promotions (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, percent INTEGER NOT NULL CHECK (percent BETWEEN 1 AND 90),
  active INTEGER NOT NULL, starts_at TEXT, ends_at TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS promotion_products (
  promotion_id TEXT NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL, PRIMARY KEY (promotion_id, product_id)
) STRICT;
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '', province TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, password_hash TEXT
) STRICT;
-- Cada pedido guarda una foto de sus datos: si después cambia un precio o se borra
-- un producto, la compra ya hecha no se altera.
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, token TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  status TEXT NOT NULL, payment_status TEXT NOT NULL, payment_provider TEXT NOT NULL, payment_id TEXT,
  is_demo INTEGER NOT NULL, stock_restored INTEGER NOT NULL, account_id TEXT,
  buyer_email TEXT NOT NULL, buyer TEXT NOT NULL,
  subtotal INTEGER NOT NULL, promo_saving INTEGER NOT NULL, first_saving INTEGER NOT NULL, first_percent INTEGER NOT NULL,
  shipping_cost INTEGER, zone_name TEXT, total INTEGER NOT NULL,
  CHECK (status <> 'pagado' OR payment_status IN ('acreditado', 'reembolsado'))
) STRICT;
CREATE INDEX IF NOT EXISTS orders_email ON orders (buyer_email);
CREATE INDEX IF NOT EXISTS orders_date ON orders (created_at);
CREATE TABLE IF NOT EXISTS order_items (
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, position INTEGER NOT NULL,
  product_id TEXT NOT NULL, name TEXT NOT NULL, color TEXT NOT NULL, image TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0), price INTEGER NOT NULL, unit INTEGER NOT NULL, percent INTEGER NOT NULL,
  kind TEXT, promo_name TEXT, PRIMARY KEY (order_id, position)
) STRICT;
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
  subject TEXT NOT NULL, message TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL) STRICT;

-- Acceso. Solo se guardan derivaciones scrypt y huellas de sesión, nunca secretos.
CREATE TABLE IF NOT EXISTS admins (username TEXT PRIMARY KEY, password_hash TEXT NOT NULL, updated_at TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('admin', 'customer')),
  subject TEXT NOT NULL, expires_at INTEGER NOT NULL
) STRICT;
