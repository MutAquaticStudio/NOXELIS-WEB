# NØXELIS PARFUMS — Web Platform

## What this project is
Premium experimental e-commerce site for NØXELIS PARFUMS, a niche perfume brand.
Tagline: "Scent, Engineered." Concept: an **olfactive operating system** — the site
behaves like a precision instrument, not a shop.

A fully working single-file prototype exists at `prototype/noxelis-parfums.html`.
It is the **source of truth** for visuals, copy, motion, data shapes and behavior.
Open it in a browser before building anything. The goal of this repo is to port it
to a production Next.js app, then attach a real commerce backend.

## Working with NOX (the founder)
- Respond in **Vietnamese**. Code, comments, and commit messages in **English**.
- NOX prefers direct, concise answers and iterative deliverables. Ship small
  working phases; don't dump giant unreviewable diffs.
- Never invent brand copy without flagging it — brand voice is precise and technical.

## Hard design rules (non-negotiable)
- Monochrome only: black / white / gray / silver. **No colors, no cyberpunk neon.**
- Tokens (from prototype `:root`): bg `#030303`, text `#F4F4F4`, silver `#CFCFCF`,
  muted `#8A8A8A`, dim `#565656`, line `rgba(255,255,255,.14)`,
  line-soft `rgba(255,255,255,.07)`, glow `rgba(255,255,255,.18)`.
- Fonts: Jost (display, geometric) + IBM Plex Mono (technical metadata).
- Motion: slow, precise, engineered. Easing `cubic-bezier(.16,1,.3,1)`. No bounce,
  no easter-egg animations. Everything must respect `prefers-reduced-motion`.
- The animated background is **reconstructed live** (WebGL + SVG + HTML layers),
  never a static image. Important text never renders inside WebGL.
- The gauge-Ø wordmark (circle + tick ring + diagonal slash) is the brand signature.

## Target stack
- Next.js (App Router) + TypeScript + Tailwind
- React Three Fiber + drei for the background instrument
- Zustand for cart state, Framer Motion for UI transitions
- Deploy target: Cloudflare Pages (NOX has a Cloudflare account)

## Component map (prototype section → component)
| Prototype                          | Component                       |
|------------------------------------|---------------------------------|
| `OlfactiveSystemBackground()` (JS) | `<OlfactiveSystem/>` (R3F)      |
| Hero + gauge-Ø logo + annotations  | `<Hero/>`, `<GaugeO/>`, `<TechnicalAnnotations/>` |
| `cardHTML()` collection grid       | `<ProductGrid/>`, `<ProductCard/>` |
| `dossierHTML()` product view       | `app/specimen/[id]/page.tsx` → `<ProductDossier/>` |
| `EvoTimeline` class                | `<ScentTimeline/>`              |
| Profile bars / molecule SVG        | `<TechnicalProfile/>`, `<MoleculeMap/>` |
| Cart drawer + `Store`              | `<CartDrawer/>` + `useCart` (Zustand) |
| `CommerceAdapter`                  | `lib/commerce.ts` — **the only backend touchpoint** |
| `PRODUCTS` array                   | `lib/products.ts` (same shape)  |

## Commerce rules
- All checkout/cart persistence flows through `lib/commerce.ts` with the same
  interface as the prototype's `CommerceAdapter`. UI must never call a backend
  directly. Mock provider first; Cloudflare Workers + D1 order API later
  (see PORT_PLAN.md Phase 5); Shopify/Medusa remain drop-in options.
- Prices in USD. 3 SKUs: NX-Ø-01 BLACK CURRENT $265, NX-Ø-02 SKIN VOLTAGE $185,
  NX-Ø-03 VOID RESIDUE $245.

## Quality floor
- 60fps target; reduce particle count on mobile; pause RAF when tab hidden.
- Keyboard focus visible, aria labels on interactive elements, Esc closes overlays.
- Lighthouse: no layout shift from the WebGL layer; fonts with local fallbacks.

## Conventions
- Small commits per phase, conventional commit messages (`feat:`, `fix:`, `port:`).
- Before marking a phase done: run `npm run build` and `npm run lint`, then show
  NOX what to verify in the browser.
- Follow PORT_PLAN.md phase order. Do not skip ahead without asking.
