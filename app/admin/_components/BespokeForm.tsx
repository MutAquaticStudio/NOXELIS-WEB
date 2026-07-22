"use client";

import { useActionState } from "react";
import { createBespokeAction, type BespokeFormState } from "../_actions/bespoke";

export function BespokeForm() {
  const [state, formAction, pending] = useActionState<BespokeFormState, FormData>(createBespokeAction, {});

  return (
    <form action={formAction} className="admin-form">
      {state.error && <div className="admin-error">{state.error}</div>}

      <fieldset className="admin-fieldset">
        <span className="legend">CLIENT</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>NAME</label>
            <input name="client_name" required autoComplete="name" />
          </div>
          <div className="admin-field">
            <label>EMAIL</label>
            <input name="client_email" type="email" required autoComplete="email" />
          </div>
          <div className="admin-field">
            <label>PHONE (OPTIONAL)</label>
            <input name="client_phone" type="tel" autoComplete="tel" />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">REQUEST</span>
        <div className="admin-field">
          <label>BRIEF</label>
          <textarea name="brief" rows={7} required />
        </div>
        <div className="admin-grid">
          <div className="admin-field">
            <label>INDICATIVE BUDGET (WHOLE USD, OPTIONAL)</label>
            <input name="budget_usd" type="number" min={0} max={1000000} step={1} />
          </div>
          <div className="admin-field">
            <label>TARGET DATE (OPTIONAL)</label>
            <input name="target_date" type="date" />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">INTERNAL</span>
        <div className="admin-field">
          <label>NOTES (OPTIONAL)</label>
          <textarea name="internal_notes" rows={5} />
        </div>
      </fieldset>

      <button type="submit" className="admin-submit" disabled={pending}>
        {pending ? "SAVING..." : "CREATE BESPOKE REQUEST"}
      </button>
    </form>
  );
}
