"use client";

import Link from "next/link";
import type { Product } from "@/lib/products";
import { money } from "@/lib/products";
import { useCart, useCartUI } from "@/lib/cart";
import { BottleArt } from "./BottleArt";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

/* The dossier is a native link so its keyboard behavior remains reliable
   while the purchase action stays a separate, explicit control. */
export function ProductCard({ product: p }: { product: Product }) {
  const add = useCart((s) => s.add);
  const showToast = useCartUI((s) => s.showToast);

  return (
    <article className="card reveal">
      <Link className="card-dossier-link" href={`/specimen/${p.id}`} aria-label={`Open dossier: ${p.name}`}>
        <CornerBrackets />
        <header className="card-top mono">
          <span>{p.code}</span>
          <span className="tag">{p.behavior}</span>
        </header>
        <div className="card-ticks" aria-hidden="true"></div>
        <figure className="bottle-stage">
          <span className="stage-ring"></span>
          <span className="stage-cross"></span>
          <BottleArt product={p} w={116} ctx="card" />
        </figure>
        <h3 className="card-name">{p.name}</h3>
        <p className="card-accord">{p.accord}</p>
        <div className="card-meta mono">
          {p.concentration} {"\u00b7"} {p.volume} {"\u00b7"} BATCH {p.batch}
        </div>
      </Link>

      <footer className="card-foot">
        <div className="price">
          {money(p.price)} <span>USD</span>
        </div>
        <div className="card-actions">
          <Link className="btn-min" href={`/specimen/${p.id}`}>
            VIEW FORMULA
          </Link>
          <button
            type="button"
            className="btn-min solid"
            aria-label={`Add ${p.name} to cart`}
            onClick={() => {
              add(p.id);
              showToast(`${p.code} // ADDED TO MANIFEST`);
            }}
          >
            ADD +
          </button>
        </div>
      </footer>
    </article>
  );
}
