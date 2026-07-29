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
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1, -- compatibility flag; live rows keep this at 1
  catalog_status TEXT NOT NULL DEFAULT 'LIVE'
    CHECK (catalog_status IN ('LIVE', 'HIDDEN', 'ARCHIVED')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_products_sort ON products (sort_order);
CREATE INDEX IF NOT EXISTS idx_products_catalog_status_sort ON products (catalog_status, sort_order);

-- Private admin queue for made-to-order enquiries. It is deliberately not
-- exposed on the storefront: access is controlled by the /admin edge policy.
CREATE TABLE IF NOT EXISTS bespoke_requests (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'NEW'
    CHECK (status IN ('NEW', 'CONSULTING', 'QUOTED', 'CONFIRMED', 'CLOSED')),
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT,
  brief TEXT NOT NULL,
  budget_usd INTEGER,
  target_date TEXT,
  internal_notes TEXT,
  public_submission_key TEXT
);
CREATE INDEX IF NOT EXISTS idx_bespoke_requests_status_created
  ON bespoke_requests (status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bespoke_requests_public_submission_key
  ON bespoke_requests (public_submission_key)
  WHERE public_submission_key IS NOT NULL;
