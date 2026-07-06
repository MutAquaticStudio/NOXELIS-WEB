import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/products-db";
import type { CartProduct } from "@/lib/products";

/* The only D1 read exposed to the browser — just enough for the
   cart drawer to render rows and compute the subtotal client-side.
   D1 itself is never reachable from the browser (see lib/cart.ts). */
export async function GET() {
  const products = await getAllProducts();
  const summary: CartProduct[] = products.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    concentration: p.concentration,
    volume: p.volume,
    price: p.price,
    visual: p.visual,
    imageUrl: p.imageUrl,
  }));
  return NextResponse.json(summary);
}
