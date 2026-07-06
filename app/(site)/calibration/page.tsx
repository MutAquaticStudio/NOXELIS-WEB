import type { Metadata } from "next";
import { getAllProducts } from "@/lib/products-db";
import { CalibrationTool } from "@/components/calibration/CalibrationTool";

export const metadata: Metadata = {
  title: "CALIBRATION — NØXELIS PARFUMS",
  description: "Operate the same engineering axes used to define every specimen — projection, longevity, volatility — and read a real match score against the active archive.",
};

/* CALIBRATION — not a quiz. The visitor drives the same three profile
   axes shown on every dossier (TechnicalProfile) and gets a real
   vector-distance match against the catalog, computed client-side
   (lib/calibration.ts). Below BESPOKE_MATCH_THRESHOLD it routes into
   /bespoke with the coordinates carried over as query params. */
export default async function CalibrationPage() {
  const products = await getAllProducts();
  return (
    <section className="section" id="calibration">
      <div className="section-head reveal">
        <span className="sec-idx">02·B</span>
        <h2 className="sec-title">CALIBRATION</h2>
        <span className="sec-sub">SET COORDINATES // READ MATCH AGAINST ACTIVE ARCHIVE</span>
      </div>
      <div className="reveal in">
        <CalibrationTool products={products} />
      </div>
    </section>
  );
}
