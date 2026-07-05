import Link from "next/link";
import { byId } from "@/lib/products";
import { ScentTimeline } from "@/components/dossier/ScentTimeline";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

export function FormulaSection() {
  const specimen = byId("nx-o-02")!;
  return (
    <section className="section" id="formula">
      <div className="section-head reveal">
        <span className="sec-idx">03</span>
        <h2 className="sec-title">FORMULA IN MOTION</h2>
        <span className="sec-sub">LIVE READOUT // 8-HOUR WEAR CYCLE</span>
      </div>
      <div className="reveal">
        <div className="evo-head mono">
          <span>SPECIMEN — NX-Ø-02 SKIN VOLTAGE</span>
          <span>SKIN BEHAVIOR: REACTIVE</span>
        </div>
        <ScentTimeline product={specimen} />
        <div className="evo-cta">
          <Link className="btn" href="/specimen/nx-o-02">
            <CornerBrackets />
            OPEN FULL DOSSIER
          </Link>
        </div>
      </div>
    </section>
  );
}
