"use client";

import { useActionState } from "react";
import { requestPasswordReset, type AuthState } from "../login/actions";
import { field } from "../login/login-form";

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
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
      <button disabled={pending} className="btn w-full">
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
