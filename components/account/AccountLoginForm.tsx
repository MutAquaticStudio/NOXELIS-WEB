"use client";

import { useActionState } from "react";
import { requestMagicLinkAction, type LoginFormState } from "@/app/(site)/account/login/_actions";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

const initialState: LoginFormState = {};

export function AccountLoginForm({ expired }: { expired: boolean }) {
  const [state, formAction, pending] = useActionState(requestMagicLinkAction, initialState);

  if (state.sent) {
    return (
      <div className="bespoke-done">
        <h3>CHECK YOUR EMAIL</h3>
        <p>
          A sign-in link was sent. It expires in 15 minutes and can only be used once. Close this tab and
          open the link from your inbox.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="bespoke-form" style={{ marginTop: 0 }}>
      {expired && <div className="admin-error">⚠ THAT LINK EXPIRED OR WAS ALREADY USED — REQUEST A NEW ONE</div>}
      {state.error && <div className="admin-error">⚠ {state.error}</div>}
      <label>
        EMAIL
        <input name="email" type="email" required autoComplete="email" placeholder="you@domain.com" />
      </label>
      <button className="btn solid" type="submit" disabled={pending} style={{ justifySelf: "start" }}>
        <CornerBrackets />
        {pending ? "SENDING…" : "SEND SIGN-IN LINK"}
      </button>
    </form>
  );
}
