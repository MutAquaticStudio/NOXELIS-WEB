"use client";

import { useActionState, useRef, useState } from "react";
import { addWearLogAction, type WearLogFormState } from "@/app/(site)/account/_actions";

const initialState: WearLogFormState = {};

function addMonths(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function WearLogForm({ ownedProducts }: { ownedProducts: { id: string; code: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(addWearLogAction, initialState);
  const [projection, setProjection] = useState(0.5);
  const [longevity, setLongevity] = useState(0.5);
  const sealInputRef = useRef<HTMLInputElement>(null);
  const [minSealDate] = useState(() => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10));

  if (!ownedProducts.length) return null;

  return (
    <form action={formAction} className="bespoke-form" style={{ marginTop: 0 }}>
      {state.error && <div className="admin-error">⚠ {state.error}</div>}
      {state.ok && <div className="bespoke-prefill-note">ENTRY LOGGED — THANK YOU FOR THE DATA</div>}

      <div className="bespoke-grid">
        <label>
          SPECIMEN
          <select name="product_id" required>
            {ownedProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          DATE WORN
          <input name="worn_at" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
        </label>
      </div>

      <div className="cal-slider-row">
        <label htmlFor="wl-projection">OBSERVED PROJECTION</label>
        <input
          id="wl-projection"
          className="cal-slider"
          name="observed_projection"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={projection}
          onChange={(e) => setProjection(Number(e.target.value))}
        />
        <span className="num mono">{projection.toFixed(2)}</span>
      </div>
      <div className="cal-slider-row">
        <label htmlFor="wl-longevity">OBSERVED LONGEVITY</label>
        <input
          id="wl-longevity"
          className="cal-slider"
          name="observed_longevity"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={longevity}
          onChange={(e) => setLongevity(Number(e.target.value))}
        />
        <span className="num mono">{longevity.toFixed(2)}</span>
      </div>

      <label>
        NOTE {"—"} REQUIRED IF SEALING A CAPSULE, OPTIONAL OTHERWISE
        <textarea name="note" rows={2} placeholder="What's happening today? This is what comes back to you." />
      </label>

      <div className="bespoke-grid">
        <label>
          SEAL FOR (OPTIONAL) — DELIVERED BACK BY EMAIL ON THIS DATE
          <input ref={sealInputRef} name="seal_until" type="date" min={minSealDate} />
        </label>
        <div className="admin-status-row" style={{ alignItems: "end", paddingBottom: 2 }}>
          <button type="button" className="admin-btn" onClick={() => sealInputRef.current && (sealInputRef.current.value = addMonths(6))}>
            +6 MONTHS
          </button>
          <button type="button" className="admin-btn" onClick={() => sealInputRef.current && (sealInputRef.current.value = addMonths(12))}>
            +1 YEAR
          </button>
        </div>
      </div>

      <button className="btn solid" type="submit" disabled={pending} style={{ justifySelf: "start" }}>
        {pending ? "LOGGING…" : "LOG ENTRY"}
      </button>
    </form>
  );
}
