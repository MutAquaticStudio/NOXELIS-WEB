-- NØXELIS orders — D1 schema (applied to the real DB on 2026-07-06;
-- kept here for local dev: wrangler d1 execute noxelis-orders --local --file schema.sql)
--
-- MIGRATION (2026-07-06, product photos): the real DB and any local D1
-- created before this date are missing products.image_url. Run once:
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE products ADD COLUMN image_url TEXT"
--   wrangler d1 execute noxelis-orders --local  --command "ALTER TABLE products ADD COLUMN image_url TEXT"
-- (CREATE TABLE IF NOT EXISTS below won't add the column to an existing table.)
--
-- MIGRATION (2026-07-06, bespoke): new table, safe to apply with the
-- CREATE TABLE IF NOT EXISTS below via:
--   wrangler d1 execute noxelis-orders --remote --file schema.sql
-- (re-running the whole file is safe — every statement is IF NOT EXISTS)
--
-- MIGRATION (2026-07-06, formula changelog): the real DB and any local
-- D1 created before this date are missing products.changelog_json. Run:
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE products ADD COLUMN changelog_json TEXT NOT NULL DEFAULT '[]'"
--   wrangler d1 execute noxelis-orders --local  --command "ALTER TABLE products ADD COLUMN changelog_json TEXT NOT NULL DEFAULT '[]'"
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

-- NØXELIS products — single source of truth for catalog data (Phase 7).
-- Nested shapes stored as JSON TEXT, same convention as orders.lines_json.
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,               -- e.g. "nx-o-01" — immutable after create (referenced by orders.lines_json)
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  batch TEXT NOT NULL,
  tagline TEXT NOT NULL,
  concentration TEXT NOT NULL,
  volume TEXT NOT NULL,
  price INTEGER NOT NULL,            -- whole USD
  accord TEXT NOT NULL,
  behavior TEXT NOT NULL,
  visual_type TEXT NOT NULL,         -- 'mineral' | 'voltage' | 'smoke'
  visual_level REAL NOT NULL,
  notes_json TEXT NOT NULL,          -- { top: string[], heart: string[], base: string[] }
  profile_json TEXT NOT NULL,        -- { projection, longevity, volatility, texture, temperature, mood }
  evolution_json TEXT NOT NULL,      -- [{ t, phase, d, mix:[n,n,n] }, ...] — variable length
  molecules_json TEXT NOT NULL,      -- string[]
  story TEXT NOT NULL,               -- may contain inline <em> markup (dangerouslySetInnerHTML)
  image_url TEXT,                    -- optional real product photo, served from R2 via /media/[key]
  changelog_json TEXT NOT NULL DEFAULT '[]', -- [{ version, date, note }, ...] reformulation history, public
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1, -- 0 = soft-deleted: hidden from storefront, kept for historical orders
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_products_sort ON products (sort_order);

-- Bespoke formulation requests — CALIBRATION routes here when no active
-- specimen reads within tolerance (lib/calibration.ts). Reviewed/managed
-- from /admin/bespoke; no automated pricing or fulfillment.
CREATE TABLE IF NOT EXISTS bespoke_requests (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'NEW', -- NEW | CONTACTED | QUOTED | CLOSED
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  desired_projection REAL,
  desired_longevity REAL,
  desired_volatility REAL,
  mood_notes TEXT,
  budget TEXT,
  source TEXT NOT NULL DEFAULT 'direct' -- 'calibration' | 'direct'
);
CREATE INDEX IF NOT EXISTS idx_bespoke_created ON bespoke_requests (created_at DESC);
