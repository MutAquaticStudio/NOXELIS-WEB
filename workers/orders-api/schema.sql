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
--
-- MIGRATION (2026-07-06, customer accounts): new tables, safe to apply
-- with the CREATE TABLE IF NOT EXISTS below via:
--   wrangler d1 execute noxelis-orders --remote --file schema.sql
-- Orders are NOT linked by a foreign key — /account matches orders to
-- a signed-in customer by email at read time (see lib/account-db.ts),
-- so guest checkout needs no changes at all.
--
-- MIGRATION (2026-07-07, memory capsules): new table, same safe
-- re-run via `wrangler d1 execute noxelis-orders --remote --file
-- schema.sql`. Also requires deploying workers/capsule-cron (see its
-- own README note) — that Worker is what actually delivers capsules.
--
-- MIGRATION (2026-07-07, transmission gift): the real DB and any
-- local D1 created before this date are missing these columns. Run:
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN is_gift INTEGER NOT NULL DEFAULT 0"
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_recipient_email TEXT"
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_message TEXT"
--   wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_unlock_token TEXT"
-- (run against --local too for both orders-api/ and the project root)
--
-- MIGRATION (2026-07-07, archive/journal): new table, safe to apply
-- with the CREATE TABLE IF NOT EXISTS below via:
--   wrangler d1 execute noxelis-orders --remote --file schema.sql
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
  subtotal_usd INTEGER NOT NULL,
  is_gift INTEGER NOT NULL DEFAULT 0,
  gift_recipient_email TEXT,        -- notified + required to view /unlock/[token]
  gift_message TEXT,
  gift_unlock_token TEXT            -- NULL unless is_gift; bearer token, same model as magic_links
);
CREATE INDEX IF NOT EXISTS idx_orders_gift_token ON orders (gift_unlock_token);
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

-- Customer accounts — passwordless (magic link email). No PII beyond
-- what checkout already collects; orders are matched by email at read
-- time in /account, not by a foreign key (see comment above).
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One-time login tokens emailed to the customer; consumed on first use.
CREATE TABLE IF NOT EXISTS magic_links (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_magic_links_expires ON magic_links (expires_at);

-- Signed-in sessions — opaque token in an httpOnly cookie, looked up
-- server-side on every /account request (lib/auth.ts).
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Customer-submitted wear observations — the data behind the dossier's
-- OBSERVED variance readout (lib/wear-log-db.ts). Self-reported, on
-- the same 0–1 scale as products.profile so it's directly comparable
-- to the engineered spec.
CREATE TABLE IF NOT EXISTS wear_logs (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  worn_at TEXT NOT NULL,             -- date the customer applied it, e.g. 2026-07-06
  observed_projection REAL,
  observed_longevity REAL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_wear_logs_product ON wear_logs (product_id);
CREATE INDEX IF NOT EXISTS idx_wear_logs_customer ON wear_logs (customer_id);

-- Memory capsules — sealed when logging a wear entry with a future
-- "seal until" date; delivered by workers/capsule-cron on a daily
-- cron, which flips delivered to 1 once the email goes out. Also
-- readable any time from /account ("PLAYBACK") — pending or not.
CREATE TABLE IF NOT EXISTS memory_capsules (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  customer_email TEXT NOT NULL, -- denormalized: capsule-cron never touches `customers`
  product_id TEXT NOT NULL,
  note TEXT NOT NULL,
  worn_at TEXT NOT NULL,
  deliver_at TEXT NOT NULL,     -- date, e.g. 2027-07-07
  delivered INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_memory_capsules_due ON memory_capsules (delivered, deliver_at);
CREATE INDEX IF NOT EXISTS idx_memory_capsules_customer ON memory_capsules (customer_id);

-- Archive / lab journal — admin-authored posts (lib/journal-db.ts),
-- managed at /admin/journal, read at /archive. `body` is trusted
-- admin content: paragraphs separated by blank lines, inline <em>/
-- <strong> allowed (same dangerouslySetInnerHTML convention as
-- products.story). Drafts (published=0) never appear publicly.
CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY,               -- slug, immutable after create — the /archive/[id] URL
  title TEXT NOT NULL,
  dek TEXT,                          -- optional standfirst / subtitle
  body TEXT NOT NULL,
  date TEXT NOT NULL,                -- display date, e.g. 2026-07
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_journal_published ON journal_entries (published, created_at DESC);
