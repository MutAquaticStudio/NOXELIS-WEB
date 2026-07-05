import Link from "next/link";
import type { Product } from "@/lib/products";
import { PRODUCTS, money } from "@/lib/products";
import { BottleArt } from "@/components/catalog/BottleArt";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { CornerBrackets } from "@/components/hero/CornerBrackets";
import { DossierStage } from "./DossierStage";
import { DossierEscape } from "./DossierEscape";
import { ScentTimeline } from "./ScentTimeline";
import { TechnicalProfile } from "./TechnicalProfile";
import { MoleculeMap } from "./MoleculeMap";

const ROMAN = ["I", "II", "III"] as const;
const NOTE_KEYS = ["top", "heart", "base"] as const;

export function ProductDossier({ product: p }: { product: Product }) {
  const idx = PRODUCTS.indexOf(p);
  const others = PRODUCTS.filter((x) => x !== p);

  return (
    <article className="dossier">
      <DossierEscape />
      <div className="dossier-bar mono">
        <Link className="back-link" href="/#collection">
          ← RETURN TO COLLECTION
        </Link>
        <span>
          ARCHIVE / SPECIMEN / {p.code} · {String(idx + 1).padStart(2, "0")}·03
        </span>
      </div>

      <div className="dossier-top">
        <DossierStage>
          <span className="ring2"></span>
          <span className="stage-ring"></span>
          <span className="stage-cross"></span>
          <BottleArt product={p} w={198} ctx="dossier" />
          <span className="stage-label mono">SPECIMEN UNDER OBSERVATION</span>
          <span className="stage-label2 mono">{`BATCH ${p.batch} // ${p.behavior}`}</span>
        </DossierStage>

        <div>
          <div className="d-code mono">
            {p.code} — BATCH {p.batch}
          </div>
          <h1 className="d-name">{p.name}</h1>
          <p className="d-tag">{p.tagline}</p>
          <div className="d-chips">
            <span className="chip">{p.concentration}</span>
            <span className="chip">{p.volume}</span>
            <span className="chip">SKIN: {p.behavior}</span>
          </div>
          <p className="d-accord">{p.accord}</p>
          <div className="d-buy">
            <div className="d-price">
              {money(p.price)} <span>USD</span>
            </div>
            {/* No-op until Phase 4 wires useCart */}
            <button className="btn solid">
              <CornerBrackets />
              ADD TO CART
            </button>
          </div>
          <p className="d-micro mono">SMALL BATCH · HAND-FILLED · SHIPS WORLDWIDE // DISPATCH 48H</p>

          <div className="d-section">
            <div className="d-section-head">
              <span className="sec-idx">D-01</span>
              <h3>SCENT ARCHITECTURE</h3>
            </div>
            <div className="notes-grid">
              {NOTE_KEYS.map((k, ci) => (
                <div className="notes-col" key={k}>
                  <h5 className="mono">
                    <span>{ROMAN[ci]}</span>
                    {k.toUpperCase()}
                  </h5>
                  <ul>
                    {p.notes[k].map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="d-section reveal">
        <div className="d-section-head">
          <span className="sec-idx">D-02</span>
          <h3>SKIN EVOLUTION</h3>
          <span className="sec-sub mono" style={{ marginLeft: "auto" }}>
            8-HOUR WEAR CYCLE
          </span>
        </div>
        <ScentTimeline product={p} />
      </div>

      <div className="d-section reveal">
        <div className="d-section-head">
          <span className="sec-idx">D-03</span>
          <h3>TECHNICAL PROFILE</h3>
        </div>
        <TechnicalProfile product={p} />
      </div>

      <div className="d-section reveal">
        <div className="d-section-head">
          <span className="sec-idx">D-04</span>
          <h3>FORMULA STORY</h3>
        </div>
        <div className="story-grid">
          {/* story carries the prototype's inline <em> markup */}
          <p dangerouslySetInnerHTML={{ __html: p.story }} />
          <MoleculeMap product={p} />
        </div>
      </div>

      <div className="d-section related">
        <div className="d-section-head">
          <span className="sec-idx">D-05</span>
          <h3>RELATED SPECIMENS</h3>
        </div>
        <ProductGrid products={others} />
      </div>
    </article>
  );
}
