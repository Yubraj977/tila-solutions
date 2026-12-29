"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "../login/actions";
import { field } from "../login/login-form";

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">New password</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Type it again</span>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <div aria-live="polite">{state.error && <p className="text-sm text-danger">{state.error}</p>}</div>
      <button disabled={pending} className="btn btn-solid w-full">
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
