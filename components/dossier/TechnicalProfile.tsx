import type { Product } from "@/lib/products";
import type { CSSProperties } from "react";

function ProfBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="prof-row">
      <span className="lbl mono">{label}</span>
      <div className="prof-track">
        <i style={{ "--w": `${pct}%` } as CSSProperties}></i>
      </div>
      <span className="num mono">{String(pct).padStart(3, "0")}</span>
    </div>
  );
}

function ProfVal({ label, value }: { label: string; value: string }) {
  return (
    <div className="prof-val">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/* Bars animate to var(--w) when the parent .reveal gains .in */
export function TechnicalProfile({ product: p }: { product: Product }) {
  return (
    <div className="prof-grid">
      <ProfBar label="PROJECTION" value={p.profile.projection} />
      <ProfVal label="TEXTURE" value={p.profile.texture} />
      <ProfBar label="LONGEVITY" value={p.profile.longevity} />
      <ProfVal label="TEMPERATURE" value={p.profile.temperature} />
      <ProfBar label="VOLATILITY" value={p.profile.volatility} />
      <ProfVal label="MOOD" value={p.profile.mood} />
    </div>
  );
}
