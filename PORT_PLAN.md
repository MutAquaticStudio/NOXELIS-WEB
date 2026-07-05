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

## Later (do not start unless asked)
- CMS for products, Shopify/Medusa migration, i18n (EN/VI), Archive/journal CMS,
  3D bottle models replacing SVG in the dossier stage.
