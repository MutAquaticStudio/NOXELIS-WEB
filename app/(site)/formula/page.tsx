import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts } from "@/lib/products-db";
import { ScentTimeline } from "@/components/dossier/ScentTimeline";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

export const metadata: Metadata = {
  title: "FORMULA IN MOTION — NØXELIS PARFUMS",
  description: "Live readout of all active specimens across the 8-hour wear cycle.",
};

/* All wear cycles side by side — pure product data, no new copy.
   Each block reuses the home FORMULA section pattern. */
export default async function FormulaPage() {
  const products = await getAllProducts();
  return (
    <section className="section" id="formula">
      <div className="section-head reveal">
        <span className="sec-idx">03</span>
        <h2 className="sec-title">FORMULA IN MOTION</h2>
        <span className="sec-sub">LIVE READOUT // 8-HOUR WEAR CYCLE × {products.length}</span>
      </div>
      {products.map((p, i) => (
        <div className="reveal" key={p.id} style={i > 0 ? { marginTop: "clamp(60px,9vw,110px)" } : undefined}>
          <div className="evo-head mono">
            <span>
              SPECIMEN — {p.code} {p.name}
            </span>
            <span>SKIN BEHAVIOR: {p.behavior}</span>
          </div>
          <ScentTimeline product={p} />
          <div className="evo-cta">
            <Link className="btn" href={`/specimen/${p.id}`}>
              <CornerBrackets />
              OPEN FULL DOSSIER
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}
