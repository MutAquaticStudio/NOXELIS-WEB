"use client";

import { useCart, useCartUI } from "@/lib/cart";
import type { Product } from "@/lib/products";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

/* Dossier buy button — adding from the dossier opens the drawer
   (prototype behavior), while grid cards show a toast instead. */
export function AddToCartButton({ product: p }: { product: Product }) {
  const add = useCart((s) => s.add);
  const openCart = useCartUI((s) => s.openCart);

  return (
    <button
      className="btn solid"
      onClick={() => {
        add(p.id);
        openCart();
      }}
    >
      <CornerBrackets />
      ADD TO CART
    </button>
  );
}
