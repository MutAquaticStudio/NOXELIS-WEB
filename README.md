# NØXELIS PARFUMS — web platform

Premium e-commerce for NØXELIS PARFUMS. *Scent, Engineered.*
Next.js (App Router) + R3F, static-exported to Cloudflare Pages;
orders served by a Cloudflare Worker + D1.

The reference prototype lives at `prototype/noxelis-parfums.html` —
it is the source of truth for visuals, copy, motion and data shapes.

## Architecture

| Piece | Where | Notes |
|---|---|---|
| Site (static export) | Cloudflare Pages — **https://noxelis.co** (also **https://noxelis.pages.dev**) | `npm run build` → `out/` |
| Orders API | Worker **https://noxelis-orders-api.m-thuanwork.workers.dev** (`workers/orders-api`) | POST/GET `/api/orders` |
| Orders DB | D1 `noxelis-orders` (APAC) | schema in `workers/orders-api/schema.sql` |
| Commerce switch | `lib/commerce.ts` | the only backend touchpoint |

Live and verified end-to-end on 2026-07-06: an order placed on the
public site landed in the real D1 with the server-computed total.

## Local development

```bash
nvm use --lts             # Node is installed via nvm on this machine
npm install
npm run dev               # site on :3000

# orders API (separate terminal)
cd workers/orders-api
npx wrangler d1 execute noxelis-orders --local --file schema.sql   # once
npx wrangler dev --port 8787
```

`.env.local` (copy from `.env.example`):

```
NEXT_PUBLIC_COMMERCE_PROVIDER=cloudflare   # or: mock (simulated gateway)
NEXT_PUBLIC_COMMERCE_API=http://localhost:8787
```

## Production environment

Build-time vars for the site (set in the Pages project or `.env.production`):

| Var | Value |
|---|---|
| `NEXT_PUBLIC_COMMERCE_PROVIDER` | `cloudflare` |
| `NEXT_PUBLIC_COMMERCE_API` | deployed Worker URL, e.g. `https://noxelis-orders-api.<subdomain>.workers.dev` |

Worker config (`workers/orders-api/wrangler.jsonc`):

| Setting | Value |
|---|---|
| `ALLOWED_ORIGINS` var | comma-separated site origins (localhost + Pages URL) |
| `ORDER_WEBHOOK_URL` secret | optional order notification (Discord-compatible JSON `content`); set via `npx wrangler secret put ORDER_WEBHOOK_URL` |
| D1 binding `DB` | `noxelis-orders` (id in wrangler.jsonc) |

Payment instructions shown on the confirmation screen live in
`lib/payment.ts` — **fill in the real bank account details before
going live** (placeholders render verbatim).

## RUNBOOK — one page

**Update products (names, prices, notes, copy)**
1. Edit `lib/products.ts` (the Worker validates against the same file).
2. `npm run build && npm run lint`.
3. Deploy both site and worker (below) so prices stay in sync.

**Deploy the orders Worker**
```bash
cd workers/orders-api
npx wrangler deploy
```

**Deploy the site (Cloudflare Pages)**
```bash
npm run build                       # writes out/
npx wrangler pages deploy out --project-name noxelis
```

**Inspect orders**
```bash
cd workers/orders-api
npx wrangler d1 execute noxelis-orders --remote \
  --command "SELECT id, created_at, status, payment_method, customer_name, subtotal_usd FROM orders ORDER BY created_at DESC LIMIT 20"
```

**Mark an order paid/shipped**
```bash
npx wrangler d1 execute noxelis-orders --remote \
  --command "UPDATE orders SET status='PAID' WHERE id='NX-......'"
```

**Analytics** — Cloudflare dashboard → Pages project → Metrics, or
enable Web Analytics (dashboard → Analytics → Web Analytics → add
site) and paste the beacon snippet into `app/layout.tsx` if wanted.

**Rollback** — Pages keeps previous deployments: dashboard → Pages →
noxelis → Deployments → “Rollback to this deployment”.
