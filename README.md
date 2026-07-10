# NØXELIS PARFUMS — web platform

Premium e-commerce for NØXELIS PARFUMS. *Scent, Engineered.*
Next.js (App Router) + R3F, server-rendered on Cloudflare Workers via
the `@opennextjs/cloudflare` adapter; product data and orders both
live in D1, so catalog edits made in `/admin` go live instantly —
no rebuild or redeploy needed.

The reference prototype lives at `prototype/noxelis-parfums.html` —
it is the source of truth for visuals, copy, motion and data shapes.

## Architecture

| Piece | Where | Notes |
|---|---|---|
| Site (SSR on Workers) | Cloudflare Worker `noxelis-web` — **https://noxelis.co** | `npm run deploy` (OpenNext build + wrangler deploy) |
| Orders API | Worker **https://noxelis-orders-api.m-thuanwork.workers.dev** (`workers/orders-api`) | POST/GET `/api/orders` |
| Catalog + orders DB | D1 `noxelis-orders` (APAC) | schema in `workers/orders-api/schema.sql` (`orders` + `products` tables) |
| Admin panel | `/admin` on the same site, gated by Cloudflare Access | create/edit/hide products incl. the skin evolution timeline |
| Commerce switch | `lib/commerce.ts` | the only backend touchpoint |
| Product data access | `lib/products-db.ts` | D1 reads/writes, shared by the public site and `/admin` |

Live and verified end-to-end (Phase 7, 2026-07-06): a product created
in `/admin` with a variable-length (non-5-phase) skin evolution
timeline appeared on the public dossier immediately; a price edit
reflected instantly; hiding a product removed it from the storefront
while keeping it resolvable for past orders.

## Local development

```bash
nvm use --lts             # Node is installed via nvm on this machine
npm install

# one-time: seed local D1 (each Worker project has its own local D1 state)
npx wrangler d1 execute noxelis-orders --local --file workers/orders-api/schema.sql
npx wrangler d1 execute noxelis-orders --local --file workers/orders-api/seed-products.sql

npm run dev               # plain `next dev` — fast iteration, but no D1 (product pages will error)
npm run preview           # OpenNext build + wrangler dev — real Workers runtime + local D1, matches production

# orders API (separate terminal, separate local D1 state — seed it too)
cd workers/orders-api
npx wrangler d1 execute noxelis-orders --local --file schema.sql
npx wrangler d1 execute noxelis-orders --local --file seed-products.sql
npx wrangler dev --port 8787
```

Use `npm run dev` for CSS/component iteration; use `npm run preview`
whenever you touch anything that reads D1 (products, admin) since
`next dev` has no Cloudflare bindings.

`.env.local` (copy from `.env.example`):

```
NEXT_PUBLIC_COMMERCE_PROVIDER=cloudflare   # or: mock (simulated gateway)
NEXT_PUBLIC_COMMERCE_API=http://localhost:8787
```

## Production environment

Build-time vars for the site (`.env.production.local`, not committed):

| Var | Value |
|---|---|
| `NEXT_PUBLIC_COMMERCE_PROVIDER` | `cloudflare` |
| `NEXT_PUBLIC_COMMERCE_API` | the deployed orders Worker URL |

Root `wrangler.jsonc` (the site's own Worker config):

| Setting | Value |
|---|---|
| D1 binding `DB` | `noxelis-orders` (same database as the orders Worker) |
| `compatibility_flags` | `nodejs_compat` (required by `@opennextjs/cloudflare`) |

`workers/orders-api/wrangler.jsonc`:

| Setting | Value |
|---|---|
| `ALLOWED_ORIGINS` var | comma-separated site origins, supports `https://*.noxelis.pages.dev`-style wildcards |
| `SITE_ORIGIN` var | canonical site URL, used to build `/unlock/[token]` gift links — deliberately separate from `ALLOWED_ORIGINS` |
| `ORDER_WEBHOOK_URL` secret | optional order notification (Discord-compatible JSON `content`); set via `npx wrangler secret put ORDER_WEBHOOK_URL` |
| `RESEND_API_KEY` secret | required for gift-recipient emails to actually send; set via `npx wrangler secret put RESEND_API_KEY` (can be the same key as the main site's) |
| D1 binding `DB` | `noxelis-orders` |

Payment instructions shown on the confirmation screen live in
`lib/payment.ts` (bank transfer details are real, set for production).

### Cloudflare Access on `/admin` (one-time dashboard setup, not automatable)

1. Zero Trust → Settings → Authentication → Login methods → Add → **One-time PIN**.
2. Zero Trust → Access → Applications → Add → **Self-hosted** — domain `noxelis.co`, path `/admin*`.
3. Add a policy: Allow → Include → Emails → the admin's email.
4. Save. Cloudflare now blocks unauthenticated requests to `/admin*` at the edge, before they reach the Worker.
5. **Cover the raw Worker URL too.** Add `noxelis-web.<subdomain>.workers.dev/admin*` as a second destination on the same Access application — otherwise `/admin` (incl. the PII CSV export) is reachable on the unprotected `*.workers.dev` URL.

**App-level defence-in-depth (recommended).** The app also verifies the
Access JWT itself (`lib/admin-access.ts`) at the admin layout, every
admin server action, and the CSV export route — so a request that
reaches the Worker without passing Access is still rejected. It stays
inert until you set two non-secret vars on the `noxelis-web` Worker
(`wrangler.jsonc` → `vars`):

```
CF_ACCESS_TEAM_DOMAIN = "<team>.cloudflareaccess.com"
CF_ACCESS_AUD         = "<Access application AUD tag>"   # Access app → Overview → Application Audience (AUD) Tag
```

Until both are set, `/admin` relies on edge Access only (fail-open, so
nothing breaks before configuration).

### Product photos — one-time setup (R2 + column migration)

`/admin` can upload a real photo per specimen (`lib/products.ts` →
`Product.imageUrl`), served from R2 via `app/media/[...key]/route.ts`.
Before the first deploy after pulling this in, run once against the
real account:

```bash
wrangler r2 bucket create noxelis-media
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE products ADD COLUMN image_url TEXT"
```

`wrangler.jsonc` already declares the `MEDIA` R2 binding pointing at
that bucket name — nothing else to configure. Products without a
photo keep rendering the generated flacon SVG (`BottleArt.tsx`)
unchanged.

### CALIBRATION + BESPOKE — one-time table migration

`/calibration` matches visitor input against the catalog client-side
(no backend needed); when nothing clears the match threshold it
routes into `/bespoke`, which writes to a new `bespoke_requests`
table. Before the first deploy after pulling this in:

```bash
wrangler d1 execute noxelis-orders --remote --file workers/orders-api/schema.sql
```

Safe to run against the live DB — every statement in `schema.sql` is
`IF NOT EXISTS`, so this only adds the new table and leaves existing
data untouched. Manage requests at `/admin/bespoke`.

### Formula changelog — one-time column migration

Products carry an optional public reformulation history
(`Product.changelog`, edited in `/admin`, rendered on the dossier only
when non-empty). Run once against the real account:

```bash
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE products ADD COLUMN changelog_json TEXT NOT NULL DEFAULT '[]'"
```

### Archive / lab journal — one-time table migration

Admin-authored posts live in a new `journal_entries` table, managed at
`/admin/journal`, read at `/archive`. Run once (safe to re-run — every
statement is `IF NOT EXISTS`):

```bash
wrangler d1 execute noxelis-orders --remote --file workers/orders-api/schema.sql
```

The archive ships empty; write the first entries in `/admin/journal`
(create as a draft, then Publish). `body` is trusted admin content —
paragraphs are separated by a blank line, and inline `<em>` / `<strong>`
are allowed.

### Customer accounts — one-time table migration + email setup

`/account` adds passwordless customer sign-in (magic link, no
passwords stored — `lib/auth.ts`) and a self-reported wear log that
feeds an OBSERVED variance readout on the dossier once a specimen has
`MIN_WEAR_LOG_SAMPLE` reports (`lib/wear-log-db.ts`). New tables:
`customers`, `magic_links`, `sessions`, `wear_logs`.

```bash
wrangler d1 execute noxelis-orders --remote --file workers/orders-api/schema.sql
```

Safe to re-run — every statement is `IF NOT EXISTS`. Orders are
matched to a signed-in customer by email at read time, not a foreign
key, so nothing about guest checkout changes.

Magic-link emails go through [Resend](https://resend.com) if
`RESEND_API_KEY` is set:

```bash
wrangler secret put RESEND_API_KEY
```

Without it, the sign-in link is written to the Worker's console log
instead of emailed — useful for local dev, but **set the secret
before relying on this in production** or customers won't receive
their link. The `from` address in `lib/email.ts`
(`account@noxelis.co`) needs that domain verified in the Resend
dashboard.

### Memory capsules — new table + a Worker to deploy

Logging a wear entry can "seal" a capsule (note + date) that's mailed
back on a future date the customer picks — delivery is a separate
Worker, `workers/capsule-cron`, since the main site's OpenNext build
output isn't a safe place to hang a `scheduled()` handler (it's
regenerated on every deploy). One-time setup:

```bash
wrangler d1 execute noxelis-orders --remote --file workers/orders-api/schema.sql   # adds memory_capsules
cd workers/capsule-cron
wrangler secret put RESEND_API_KEY   # same key as the main site, or a separate one
wrangler deploy
```

Runs daily at 09:00 UTC (`triggers.crons` in
`workers/capsule-cron/wrangler.jsonc`) and delivers anything with
`deliver_at` on or before today. Without `RESEND_API_KEY` set it logs
what it would have sent instead of sending it — same dev fallback as
the sign-in email. Test a run manually anytime:
`curl -X POST https://noxelis-capsule-cron.<subdomain>.workers.dev/run`.

### Transmission gift — column migration + a var to set

Checking "THIS IS A TRANSMISSION" at checkout seals a message for a
recipient (not the buyer), unlocked at `/unlock/[token]`.

```bash
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN is_gift INTEGER NOT NULL DEFAULT 0"
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_recipient_email TEXT"
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_message TEXT"
wrangler d1 execute noxelis-orders --remote --command "ALTER TABLE orders ADD COLUMN gift_unlock_token TEXT"
```

`workers/orders-api/wrangler.jsonc` already sets `SITE_ORIGIN` to
`https://noxelis.co` (used to build the unlock link) — update it if
the production domain ever changes. Recipient notifications go
through the same `RESEND_API_KEY` secret as the sign-in email; also
falls back to a console log without it.

## RUNBOOK — one page

**Update products, including the skin evolution timeline**
Go to `/admin` (behind Cloudflare Access) → edit or create a
specimen → save. Changes are live immediately, no deploy needed.
Evolution timelines can have any number of phases, not just 5.

**Deploy the site** (only needed for code changes, not product edits)
```bash
npm run deploy             # opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

**Deploy the orders Worker** (only needed for code changes to order validation)
```bash
cd workers/orders-api
npx wrangler deploy
```

**Inspect orders, change status, export CSV**
Go to `/admin/orders` (behind Cloudflare Access) — stats strip
(total/revenue/pending/today), status + text search, per-row status
dropdown, and an EXPORT CSV link that respects the active filter.
The CLI is still there as a fallback:
```bash
cd workers/orders-api
npx wrangler d1 execute noxelis-orders --remote \
  --command "SELECT id, created_at, status, payment_method, customer_name, subtotal_usd FROM orders ORDER BY created_at DESC LIMIT 20"
npx wrangler d1 execute noxelis-orders --remote \
  --command "UPDATE orders SET status='PAID' WHERE id='NX-......'"
```

**Inspect/fix products directly in D1** (rarely needed — prefer `/admin`)
```bash
cd workers/orders-api
npx wrangler d1 execute noxelis-orders --remote \
  --command "SELECT id, code, name, price, active, sort_order FROM products ORDER BY sort_order"
```

**Analytics** — Cloudflare dashboard → Worker `noxelis-web` → Metrics,
or enable Web Analytics (dashboard → Analytics → Web Analytics → add
site) and paste the beacon snippet into `app/layout.tsx` if wanted.

**Rollback** — Cloudflare Workers keeps prior deployments:
`npx wrangler rollback` reverts the site or the orders Worker
independently (they're separate deploys). The retired Cloudflare
Pages project (`noxelis`, pre-Phase-7 static export) is kept as a
cold-spare fallback for the custom domain — see git history before
Phase 7 if a full rollback to the static architecture is ever needed.
