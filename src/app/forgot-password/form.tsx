"use client";

import { useActionState } from "react";
import { requestPasswordReset, verifyResetCode, type AuthState } from "../login/actions";
import { field } from "../login/login-form";

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  const [codeState, codeAction, checking] = useActionState<AuthState, FormData>(verifyResetCode, {});
  const email = state.codeEmail;

  if (email) {
    return (
      <form action={codeAction} className="space-y-4">
        <p className="text-sm text-ink">{state.message}</p>
        <input type="hidden" name="email" value={email} />
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Code from the email</span>
          <input
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,12}"
            className={`${field} tracking-[0.3em]`}
          />
        </label>
        <div aria-live="polite">{codeState.error && <p className="text-sm text-danger">{codeState.error}</p>}</div>
        <button disabled={checking} className="btn btn-solid w-full">
          {checking ? "Checking…" : "Continue"}
        </button>
        <p className="text-center text-sm text-muted">
          You can also open the link in the email, in any browser.
        </p>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <div aria-live="polite">
        {state.error && <p className="text-sm text-danger">{state.error}</p>}
        {state.message && <p className="text-sm text-ink">{state.message}</p>}
      </div>
      <button disabled={pending} className="btn btn-solid w-full">
        {pending ? "Sending…" : "Send reset code"}
      </button>
    </form>
  );
}
