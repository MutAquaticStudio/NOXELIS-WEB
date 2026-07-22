"use client";

import { useActionState } from "react";
import {
  submitPublicBespokeAction,
  type PublicBespokeFormState,
} from "@/app/(site)/bespoke/actions";

export function BespokeRequestForm() {
  const [state, formAction, pending] = useActionState<PublicBespokeFormState, FormData>(
    submitPublicBespokeAction,
    {}
  );

  return (
    <form action={formAction} className="bespoke-form">
      <div className="bespoke-honeypot" aria-hidden="true">
        <label htmlFor="bespoke-company">COMPANY</label>
        <input id="bespoke-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {state.error && (
        <p className="bespoke-form-message" role="alert">
          {state.error}
        </p>
      )}

      <div className="bespoke-form-grid">
        <label>
          NAME <b>*</b>
          <input name="client_name" required autoComplete="name" />
        </label>
        <label>
          EMAIL <b>*</b>
          <input name="client_email" type="email" required autoComplete="email" />
        </label>
        <label>
          PHONE
          <input name="client_phone" type="tel" autoComplete="tel" />
        </label>
        <label>
          TARGET DATE
          <input name="target_date" type="date" />
        </label>
      </div>

      <label className="bespoke-full-field">
        INITIAL BRIEF <b>*</b>
        <textarea name="brief" rows={8} required />
      </label>

      <label className="bespoke-budget">
        INDICATIVE BUDGET (USD)
        <input name="budget_usd" type="number" min={0} max={1000000} step={1} inputMode="numeric" />
      </label>

      <button type="submit" className="btn solid bespoke-submit" disabled={pending}>
        <i className="cb tl"></i><i className="cb tr"></i><i className="cb bl"></i><i className="cb br"></i>
        {pending ? "LOGGING REQUEST..." : "LOG BESPOKE REQUEST"}
      </button>
    </form>
  );
}
