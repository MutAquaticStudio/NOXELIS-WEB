"use client";

import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { money } from "@/lib/products";
import { BottleArt } from "./BottleArt";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

/* Specimen card — the whole card acts as a link to the dossier
   (role="link" + Enter/Space, as in the prototype); the action
   buttons stop propagation. ADD + is a no-op until Phase 4 wires
   the cart store. */
export function ProductCard({ product: p }: { product: Product }) {
  const router = useRouter();
  const open = () => router.push(`/specimen/${p.id}`);

  return (
    <article
      className="card reveal"
      tabIndex={0}
      role="link"
      aria-label={`Open dossier — ${p.name}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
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
        {p.concentration} · {p.volume} · BATCH {p.batch}
      </div>
      <footer className="card-foot">
        <div className="price">
          {money(p.price)} <span>USD</span>
        </div>
        <div className="card-actions">
          <button
            className="btn-min"
            onClick={(e) => {
              e.stopPropagation();
              open();
            }}
          >
            VIEW FORMULA
          </button>
          <button
            className="btn-min solid"
            aria-label={`Add ${p.name} to cart`}
            onClick={(e) => e.stopPropagation()}
          >
            ADD +
          </button>
        </div>
      </footer>
    </article>
  );
}
