"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { submitBespokeRequestAction, type BespokeFormState } from "@/app/(site)/bespoke/_actions";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

const initialState: BespokeFormState = {};

export function BespokeForm() {
  const [state, formAction, pending] = useActionState(submitBespokeRequestAction, initialState);
  const params = useSearchParams();
  const projection = params.get("projection");
  const longevity = params.get("longevity");
  const volatility = params.get("volatility");
  const mood = params.get("mood");
  const fromCalibration = projection !== null && longevity !== null && volatility !== null;

  if (state.requestId) {
    return (
      <div className="bespoke-done reveal in">
        <h3>REQUEST {state.requestId} — LOGGED</h3>
        <p>
          NØXELIS will review these coordinates and respond by email with next steps. Bespoke formulation is
          a manual, consultative process — expect a reply within a few business days, not an instant quote.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="bespoke-form">
      {state.error && <div className="admin-error">⚠ {state.error}</div>}

      {fromCalibration && (
        <div className="bespoke-prefill-note">
          COORDINATES CARRIED OVER FROM CALIBRATION — PROJECTION {Number(projection).toFixed(2)} · LONGEVITY{" "}
          {Number(longevity).toFixed(2)} · VOLATILITY {Number(volatility).toFixed(2)}
        </div>
      )}
      <input type="hidden" name="projection" value={projection ?? ""} />
      <input type="hidden" name="longevity" value={longevity ?? ""} />
      <input type="hidden" name="volatility" value={volatility ?? ""} />

      <div className="bespoke-grid">
        <label>
          NAME
          <input name="name" required minLength={2} autoComplete="name" />
        </label>
        <label>
          EMAIL
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          PHONE (OPTIONAL)
          <input name="phone" autoComplete="tel" />
        </label>
        <label>
          BUDGET (OPTIONAL)
          <input name="budget" placeholder="e.g. $400–600" />
        </label>
      </div>
      <label>
        DESIRED MOOD / TEXTURE / NOTES
        <textarea name="mood_notes" rows={5} defaultValue={mood ?? ""} placeholder="Describe what you want this formulation to feel like, reference specimens, occasions, materials to avoid..." />
      </label>

      <button className="btn solid" type="submit" disabled={pending} style={{ justifySelf: "start" }}>
        <CornerBrackets />
        {pending ? "TRANSMITTING…" : "TRANSMIT REQUEST"}
      </button>
    </form>
  );
}
