import Link from "next/link";
import { getAllProducts } from "@/lib/products-db";
import { ScentTimeline } from "@/components/dossier/ScentTimeline";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

/* Features the first product by sort_order — no hardcoded id, so
   this keeps working however the catalog changes in /admin. */
export async function FormulaSection() {
  const products = await getAllProducts();
  const specimen = products[0];
  if (!specimen) return null;

  return (
    <section className="section" id="formula">
      <div className="section-head reveal">
        <span className="sec-idx">03</span>
        <h2 className="sec-title">FORMULA IN MOTION</h2>
        <span className="sec-sub">LIVE READOUT // 8-HOUR WEAR CYCLE</span>
      </div>
      <div className="reveal">
        <div className="evo-head mono">
          <span>
            SPECIMEN — {specimen.code} {specimen.name}
          </span>
          <span>SKIN BEHAVIOR: {specimen.behavior}</span>
        </div>
        <ScentTimeline product={specimen} />
        <div className="evo-cta">
          <Link className="btn" href={`/specimen/${specimen.id}`}>
            <CornerBrackets />
            OPEN FULL DOSSIER
          </Link>
        </div>
      </div>
    </section>
  );
}
