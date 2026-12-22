"use client";

import { useActionState } from "react";
import { submitPayment, type PayState } from "@/app/student/payments/actions";

export function PaymentForm({ courseId }: { courseId: string }) {
  const [state, action, pending] = useActionState<PayState, FormData>(submitPayment, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="course_id" value={courseId} />
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">Transaction ID or reference from your payment</span>
        <input
          name="reference"
          required
          minLength={3}
          maxLength={200}
          autoComplete="off"
          className="w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30"
        />
      </label>
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className="btn w-full">
        {pending ? "Sending…" : "I’ve paid, send to Tila"}
      </button>
    </form>
  );
}
