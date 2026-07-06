"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { calibrate, BESPOKE_MATCH_THRESHOLD, type CalibrationInput } from "@/lib/calibration";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

const AXES: { key: keyof CalibrationInput; label: string }[] = [
  { key: "projection", label: "PROJECTION" },
  { key: "longevity", label: "LONGEVITY" },
  { key: "volatility", label: "VOLATILITY" },
];

function fmtDelta(n: number): string {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}`;
}

export function CalibrationTool({ products }: { products: Product[] }) {
  const router = useRouter();
  const [input, setInput] = useState<CalibrationInput>({ projection: 0.5, longevity: 0.5, volatility: 0.5 });
  const [mood, setMood] = useState("");

  const results = useMemo(() => calibrate(input, products), [input, products]);
  const best = results[0];
  const showBespokeCta = !best || best.matchPct < BESPOKE_MATCH_THRESHOLD;

  const openBespoke = () => {
    const params = new URLSearchParams({
      projection: input.projection.toFixed(2),
      longevity: input.longevity.toFixed(2),
      volatility: input.volatility.toFixed(2),
      mood,
    });
    router.push(`/bespoke?${params.toString()}`);
  };

  return (
    <>
      <div className="cal-controls">
        {AXES.map(({ key, label }) => (
          <div className="cal-slider-row" key={key}>
            <label htmlFor={`cal-${key}`}>{label}</label>
            <input
              id={`cal-${key}`}
              className="cal-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={input[key]}
              onChange={(e) => setInput((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
              aria-valuetext={input[key].toFixed(2)}
            />
            <span className="num mono">{input[key].toFixed(2)}</span>
          </div>
        ))}
        <div className="cal-mood">
          <label htmlFor="cal-mood">DESIRED MOOD / TEXTURE (OPTIONAL)</label>
          <input
            id="cal-mood"
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            placeholder="e.g. cold mineral, warm smoke, dense resin"
          />
        </div>
      </div>

      <div className="cal-results">
        {results.map(({ product: p, matchPct, deltas }) => (
          <div className="cal-result" key={p.id}>
            <div className="cal-result-head">
              <h4>
                {p.code} — {p.name}
              </h4>
              <span className="cal-result-pct mono">MATCH {matchPct.toFixed(1)}%</span>
            </div>
            <div className="cal-result-deltas">
              <span>
                Δ PROJECTION <b>{fmtDelta(deltas.projection)}</b>
              </span>
              <span>
                Δ LONGEVITY <b>{fmtDelta(deltas.longevity)}</b>
              </span>
              <span>
                Δ VOLATILITY <b>{fmtDelta(deltas.volatility)}</b>
              </span>
            </div>
          </div>
        ))}
      </div>

      {showBespokeCta && (
        <div className="cal-bespoke-cta reveal in">
          <span className="mono" style={{ fontSize: 9, letterSpacing: ".2em", color: "var(--dim)" }}>
            NO CONFIDENT MATCH IN THE ACTIVE ARCHIVE
          </span>
          <p>
            None of the three active specimens read within tolerance of this profile. NØXELIS can engineer a
            one-off formulation calibrated to these exact coordinates.
          </p>
          <button className="btn solid" onClick={openBespoke} style={{ justifySelf: "start" }}>
            <CornerBrackets />
            REQUEST BESPOKE FORMULATION
          </button>
        </div>
      )}
    </>
  );
}
