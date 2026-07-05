import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCTS, money } from "@/lib/products";
import { ProductGrid } from "@/components/catalog/ProductGrid";

export const metadata: Metadata = {
  title: "COLLECTION — NØXELIS PARFUMS",
  description: "Specimen archive — three active formulas. Small batch, engineered by hand.",
};

/* Full catalog page: the specimen grid plus a flat archive index
   (reuses the arch-row pattern; all content is product data). */
export default function CollectionPage() {
  return (
    <>
      <section className="section" id="collection">
        <div className="section-head reveal">
          <span className="sec-idx">02</span>
          <h2 className="sec-title">COLLECTION</h2>
          <span className="sec-sub">SPECIMEN ARCHIVE — 3 ACTIVE</span>
        </div>
        <ProductGrid products={PRODUCTS} />
      </section>

      <section className="section" aria-label="Specimen index">
        <div className="section-head reveal">
          <span className="sec-idx">02·A</span>
          <h2 className="sec-title">SPECIMEN INDEX</h2>
          <span className="sec-sub">FLAT FILE // CODE / BEHAVIOR / PRICE</span>
        </div>
        <div className="reveal">
          {PRODUCTS.map((p) => (
            <Link className="arch-row" key={p.id} href={`/specimen/${p.id}`}>
              <span className="no">{p.code}</span>
              <h4>{p.name}</h4>
              <span className="kind">{p.behavior}</span>
              <span className="date">{money(p.price)}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
