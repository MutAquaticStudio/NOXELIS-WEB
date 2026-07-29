-- Phase 7.9: explicit catalog lifecycle plus private bespoke intake.
-- Apply once to the existing noxelis-orders D1 database.

ALTER TABLE products ADD COLUMN catalog_status TEXT NOT NULL DEFAULT 'LIVE'
  CHECK (catalog_status IN ('LIVE', 'HIDDEN', 'ARCHIVED'));

-- Keep the meaning of existing rows: previously inactive products were hidden,
-- never silently treated as archived.
UPDATE products
SET catalog_status = CASE WHEN active = 1 THEN 'LIVE' ELSE 'HIDDEN' END;

CREATE INDEX IF NOT EXISTS idx_products_catalog_status_sort
  ON products (catalog_status, sort_order);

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
  internal_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_bespoke_requests_status_created
  ON bespoke_requests (status, created_at DESC);
