import type { Metadata } from "next";
import { AboutSection } from "@/components/sections/AboutSection";

export const metadata: Metadata = {
  title: "ABOUT — NØXELIS PARFUMS",
  description:
    "Independent olfactive laboratory. Small batch. Engineered by hand. Released without season.",
};

/* About page: home section verbatim plus an operations protocol
   list assembled from strings that already exist in the interface
   (dossier d-micro line) — no new claims invented. */
const PROTOCOL = [
  { no: "001", title: "BATCH DISCIPLINE", kind: "PRODUCTION", note: "SMALL BATCH · HAND-FILLED" },
  { no: "002", title: "DISPATCH WINDOW", kind: "LOGISTICS", note: "WITHIN 48H" },
  { no: "003", title: "DISTRIBUTION", kind: "COVERAGE", note: "SHIPS WORLDWIDE" },
];

export default function AboutPage() {
  return (
    <>
      <AboutSection />
      <section className="section" aria-label="Operations protocol">
        <div className="section-head reveal">
          <span className="sec-idx">05·A</span>
          <h2 className="sec-title">PROTOCOL</h2>
          <span className="sec-sub">OPERATIONS // FIXED TERMS</span>
        </div>
        <div className="reveal">
          {PROTOCOL.map((r) => (
            <div className="arch-row" key={r.no}>
              <span className="no">{r.no}</span>
              <h4>{r.title}</h4>
              <span className="kind">{r.kind}</span>
              <span className="date">{r.note}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
