"use client";

import { useActionState } from "react";
import { savePaymentInstructions, type FormState } from "./actions";

export function InstructionsForm({ value }: { value: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePaymentInstructions, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">What students see when they buy a course</span>
        <textarea
          name="payment_instructions"
          rows={5}
          defaultValue={value ?? ""}
          placeholder={"eSewa ID: 98XXXXXXXX (Tila …)\nBank: …, account name …, account number …"}
          className="w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30"
        />
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className="btn">{pending ? "Saving…" : "Save"}</button>
        {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-ink">{state.ok}</p>}
      </div>
    </form>
  );
}
