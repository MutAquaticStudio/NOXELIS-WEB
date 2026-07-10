"use client";

import { useActionState } from "react";
import type { JournalEntry } from "@/lib/journal-db";
import type { JournalFormState } from "../_actions/journal";

export function JournalForm({
  mode,
  action,
  initial,
}: {
  mode: "create" | "edit";
  action: (prev: JournalFormState, formData: FormData) => Promise<JournalFormState>;
  initial?: JournalEntry;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="admin-form">
      {state.error && <div className="admin-error">⚠ {state.error}</div>}

      <fieldset className="admin-fieldset">
        <span className="legend">ENTRY</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>SLUG (URL){mode === "edit" && " — locked after create"}</label>
            <input
              name="id"
              defaultValue={initial?.id}
              readOnly={mode === "edit"}
              required
              pattern="[a-z0-9-]+"
              placeholder="reformulation-note-01"
            />
          </div>
          <div className="admin-field">
            <label>DATE (e.g. 2026-07)</label>
            <input name="date" defaultValue={initial?.date} required placeholder="2026-07" />
          </div>
        </div>
        <div className="admin-field">
          <label>TITLE</label>
          <input name="title" defaultValue={initial?.title} required />
        </div>
        <div className="admin-field">
          <label>DEK / STANDFIRST (OPTIONAL)</label>
          <input name="dek" defaultValue={initial?.dek ?? ""} />
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">BODY — blank line separates paragraphs; inline &lt;em&gt; / &lt;strong&gt; allowed</span>
        <div className="admin-field">
          <textarea name="body" defaultValue={initial?.body} rows={16} required />
        </div>
      </fieldset>

      <button type="submit" className="admin-submit" disabled={pending}>
        {pending ? "SAVING…" : mode === "create" ? "CREATE ENTRY" : "SAVE CHANGES"}
      </button>
    </form>
  );
}
