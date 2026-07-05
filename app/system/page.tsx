import type { Metadata } from "next";
import { SystemSection } from "@/components/sections/SystemSection";

export const metadata: Metadata = {
  title: "THE SYSTEM — NØXELIS PARFUMS",
  description:
    "Doctrine of the olfactive operating system: skin as system, formula in motion.",
};

/* The doctrine page: the home SYSTEM section plus the calibration
   principles it only names in passing. Principle copy is NEW
   (draft, flagged for NOX review) — everything else is prototype
   copy verbatim. */
const PRINCIPLES = [
  {
    no: "P-01",
    title: "VOLATILITY CURVES",
    body: "Every raw material is indexed by evaporation behavior before it is admitted to a formula. We compose against the curve, not the note — what leaves first, what holds, what remains.",
  },
  {
    no: "P-02",
    title: "SKIN-BINDING",
    body: "Formulas are engineered to anchor to skin, not fabric. Fixatives are selected for lipid affinity, so the drydown is written by contact — proof the system ran.",
  },
  {
    no: "P-03",
    title: "TEMPERATURE DRIFT",
    body: "Body heat is treated as an input, not an error. Each specimen is calibrated across the skin's operating range, so the formula reads differently at rest and in motion — by design.",
  },
];

export default function SystemPage() {
  return (
    <>
      <SystemSection />
      <section className="section" aria-label="Calibration principles">
        <div className="section-head reveal">
          <span className="sec-idx">01·A</span>
          <h2 className="sec-title">CALIBRATION PRINCIPLES</h2>
          <span className="sec-sub">ENGINEERING DOCTRINE // 3 AXIOMS</span>
        </div>
        <div className="reveal">
          {PRINCIPLES.map((p) => (
            <div className="arch-row" key={p.no}>
              <span className="no">{p.no}</span>
              <div>
                <h4>{p.title}</h4>
                <p className="sys-copy" style={{ marginTop: 12, fontSize: 14 }}>
                  {p.body}
                </p>
              </div>
              <span className="kind">AXIOM</span>
              <span className="date">FIXED</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
