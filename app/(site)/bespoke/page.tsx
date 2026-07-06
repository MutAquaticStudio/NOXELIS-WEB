import type { Metadata } from "next";
import { Suspense } from "react";
import { BespokeForm } from "@/components/bespoke/BespokeForm";

export const metadata: Metadata = {
  title: "BESPOKE — NØXELIS PARFUMS",
  description: "Custom formulation requests for coordinates outside the active archive's tolerance.",
};

export default function BespokePage() {
  return (
    <section className="section" id="bespoke">
      <div className="section-head reveal">
        <span className="sec-idx">02·C</span>
        <h2 className="sec-title">BESPOKE</h2>
        <span className="sec-sub">CUSTOM FORMULATION // MANUAL REVIEW, NOT AUTOMATED</span>
      </div>
      <div className="reveal in" style={{ maxWidth: "62ch" }}>
        <p style={{ color: "var(--muted)", fontSize: 14, letterSpacing: ".02em" }}>
          A one-off formulation engineered to coordinates the active archive doesn&apos;t cover. This is a
          manual process — no instant checkout, no automated pricing. Submit the coordinates below and
          NØXELIS will follow up directly.
        </p>
      </div>
      <Suspense fallback={null}>
        <BespokeForm />
      </Suspense>
    </section>
  );
}
