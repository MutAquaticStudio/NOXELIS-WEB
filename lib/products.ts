/* Product type — structured to map 1:1 onto Shopify metafields /
   Medusa metadata, exactly as in the prototype. `story` carries
   inline <em> markup (rendered via dangerouslySetInnerHTML).

   Data lives in D1 (see lib/products-db.ts) as of Phase 7, editable
   via /admin. This file keeps only the type + pure formatting
   helper, safe to import from client or server code. */

export type Product = {
  id: string;
  code: string;
  name: string;
  batch: string;
  tagline: string;
  concentration: string;
  volume: string;
  price: number;
  accord: string;
  behavior: string;
  visual: { type: "mineral" | "voltage" | "smoke"; level: number };
  notes: { top: string[]; heart: string[]; base: string[] };
  profile: {
    projection: number;
    longevity: number;
    volatility: number;
    texture: string;
    temperature: string;
    mood: string;
  };
  evolution: { t: string; phase: string; d: string; mix: [number, number, number] }[];
  molecules: string[];
  story: string;
  /* Real product photo, served from R2 via /media/[key] — set from
     /admin. When absent, the storefront falls back to the generated
     BottleArt SVG (see components/catalog/BottleArt.tsx). */
  imageUrl?: string;
  /* Reformulation history, published as-is on the dossier (no section
     rendered when empty) — version + date + what changed and why. */
  changelog: { version: string; date: string; note: string }[];
};

export const money = (n: number) => "$" + n.toLocaleString("en-US");

/* Lightweight shape served by /api/products/summary for client-side
   cart rendering (D1 is server-only — see lib/products-db.ts and
   lib/cart.ts for why the cart can't just call getProductById). */
export type CartProduct = Pick<
  Product,
  "id" | "code" | "name" | "concentration" | "volume" | "price" | "visual" | "imageUrl"
>;
