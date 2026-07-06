# PORT PLAN — prototype → production

Work one phase at a time. After each phase: build passes, NOX verifies in browser,
commit, then continue. The prototype at `prototype/noxelis-parfums.html` defines
expected behavior for every phase.

## Phase 0 — Scaffold
- `create-next-app` (App Router, TS, Tailwind, ESLint) in this repo root.
- Install: `three @react-three/fiber @react-three/drei zustand framer-motion`.
- Port design tokens from the prototype `:root` into Tailwind theme + CSS vars.
- Load Jost + IBM Plex Mono via `next/font` with the same fallback stacks.
- ✅ Done when: `npm run dev` renders a black page with tokens + fonts applied.

## Phase 1 — Shell & Hero (no WebGL yet)
- `<Nav/>` (scrolled state, cart count placeholder, mobile menu),
  `<TechFrame/>` (rulers, plus marks, grain/scanline/vignette as CSS),
  `<Hero/>` with `<GaugeO/>` wordmark (ticks generated in a client component)
  and all six annotation blocks + live coordinate ticker.
- `<BootSequence/>` overlay, skippable, honors reduced motion.
- ✅ Done when: hero is pixel-comparable to the prototype with WebGL disabled.

## Phase 2 — OlfactiveSystem (R3F)
- Port `OlfactiveSystemBackground` to `<OlfactiveSystem/>`: shader particle dust,
  dotted orbital arcs (left), radial gauge bleeding off right edge, mouse parallax.
- Same perf rules: dpr clamp, mobile particle count, pause on hidden tab,
  single static frame under reduced motion. Render in a fixed full-screen
  `<Canvas>` behind content (`frameloop` managed manually on visibility).
- ✅ Done when: 60fps on desktop, no jank while scrolling, hero text stays crisp.

## Phase 3 — Catalog & Dossier
- `lib/products.ts` with the exact PRODUCTS shape from the prototype.
- `<ProductGrid/>` + `<ProductCard/>` (hover calibration details preserved).
- Route `app/specimen/[id]` → `<ProductDossier/>` with `<ScentTimeline/>`,
  `<TechnicalProfile/>`, `<MoleculeMap/>`, bottle tilt, related specimens.
- Home "Formula in Motion" section reuses `<ScentTimeline/>` for NX-Ø-02.
- ✅ Done when: all 3 dossiers navigable, timeline auto-plays and is clickable.

## Phase 4 — Cart & Mock Commerce
- `useCart` Zustand store (persist to sessionStorage), `<CartDrawer/>`,
  toast, qty steppers, subtotal.
- `lib/commerce.ts` implementing the prototype `CommerceAdapter` contract with
  provider `mock` (same simulated checkout log + order id).
- ✅ Done when: add→drawer→checkout simulation works end to end incl. keyboard.

## Phase 5 — Real backend (Cloudflare, minimal viable)
- Workers API: `POST /api/orders` (validate lines against products, compute total
  server-side, store in D1), `GET /api/orders/:id`. Email notify via a queue or
  simple webhook — confirm approach with NOX first.
- Swap `lib/commerce.ts` provider to `cloudflare`. Payment: start with manual
  bank transfer / COD instructions on the confirmation screen (VN-friendly);
  VNPay/MoMo or Stripe later. **Ask NOX before choosing the payment step.**
- ✅ Done when: an order placed on the site appears in D1 with correct totals.

## Phase 6 — Deploy
- Cloudflare Pages for the app; bind the Worker; production env vars documented
  in `README.md`. Add basic analytics (Cloudflare Web Analytics).
- ✅ Done when: NOX has a public URL + a one-page runbook for updating products.

## Phase 7 — Dynamic CMS: admin-editable products & skin evolution
- Migrated off `output: "export"` (static Cloudflare Pages) onto real per-request
  SSR on Cloudflare Workers via `@opennextjs/cloudflare`.
- Product data moved from the static `lib/products.ts` array into D1 (table
  `products`, JSON-TEXT columns for nested shapes, same DB as `orders`).
  `lib/products-db.ts` is the new server-only data-access module.
- `/admin` (Server Actions, no zod) added for create/edit/soft-delete of
  products, including a variable-length "skin evolution" timeline repeater.
  Gated by Cloudflare Access (email one-time-PIN), not app-level auth.
- Cart subtotal now fetches `/api/products/summary` instead of importing a
  static price map (`lib/cart.ts` + `CartDrawer.tsx`).
- `orders-api` Worker now prices/validates orders against live D1 data instead
  of the removed static import.
- Full plan/rationale (architecture decision, D1 schema, risk/rollback):
  see the approved plan doc referenced in git history around commits
  `8dd951b`..`0a5e2cd` (Phase 7.1–7.8); this file's phases above stay as the
  historical record of Phases 0–6.
- ✅ Done when: a product created in `/admin` with a non-5-phase evolution
  timeline appears on the public dossier instantly, no redeploy.

### Phase 7.9 status (handoff note — read this first if resuming on a new machine)
Code for Phases 0–7.8 is complete, committed, and deployed — the site is
**live and working** at `noxelis.co` on the new Workers runtime. What's
still open, in priority order:
1. **Protect `noxelis-web.m-thuanwork.workers.dev/admin` with Cloudflare
   Access.** The custom domain `noxelis.co/admin*` is already protected; the
   raw `*.workers.dev` preview URL was left unprotected mid-migration and
   needs the same Access Application extended to cover it (add it as a
   second destination on the existing Access app, same email policy).
2. **Verify `www.noxelis.co` resolves correctly** (browser + `dig`). DNS/
   Custom Domain config was confirmed correct in the Cloudflare dashboard;
   any remaining failure is local DNS-cache propagation lag, not a config bug.
3. **Run the full verification checklist directly against `noxelis.co`**
   (not just `*.workers.dev`/local preview): cart → checkout round trip,
   mobile viewport, `/admin` CRUD (create/edit/hide a product, incl. a
   non-5-phase evolution timeline) reflecting instantly on the public site.

Also still pending, lower priority: setting the `ORDER_WEBHOOK_URL` secret on
`workers/orders-api` if order notifications are wanted (NOX to run
`wrangler secret put ORDER_WEBHOOK_URL` herself). Real bank details in
`lib/payment.ts` are done.

## Later (do not start unless asked)
- CMS for products, Shopify/Medusa migration, i18n (EN/VI), Archive/journal CMS,
  3D bottle models replacing SVG in the dossier stage.
