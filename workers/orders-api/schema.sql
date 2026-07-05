-- NØXELIS orders — D1 schema (applied to the real DB on 2026-07-06;
-- kept here for local dev: wrangler d1 execute noxelis-orders --local --file schema.sql)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'PENDING',
  payment_method TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  shipping_address TEXT NOT NULL,
  note TEXT,
  lines_json TEXT NOT NULL,
  subtotal_usd INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at DESC);
