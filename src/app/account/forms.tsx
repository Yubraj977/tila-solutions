"use client";

import { useActionState, useRef } from "react";
import { changePassword, saveProfile, type FormState } from "./actions";

const field =
  "w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30";

function Status({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-ink">{state.ok}</p>;
  return null;
}

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Full name</span>
        <input name="full_name" required defaultValue={fullName} autoComplete="name" className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Phone (optional)</span>
        <input name="phone" type="tel" defaultValue={phone} autoComplete="tel" className={field} />
      </label>
      <p className="text-sm text-muted sm:col-span-2">Signed in as {email}</p>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await action(fd);
        ref.current?.reset();
      }}
      className="grid gap-5 sm:grid-cols-2"
    >
      <label className="space-y-1.5">
        <span className="text-sm text-muted">New password</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Type it again</span>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="btn">{pending ? "Saving…" : "Change password"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
