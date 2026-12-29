"use client";

import { useActionState, useState } from "react";
import { bookSlot, type BookState } from "../actions";
import { formatTime, KIND_LABEL, type Slot } from "@/lib/booking";

export function SlotPicker({ slots, timeZone }: { slots: Slot[]; timeZone: string }) {
  const [state, action, pending] = useActionState<BookState, FormData>(bookSlot, {});
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = slots.find((s) => `${s.kind}|${s.starts_at}` === chosen);

  return (
    <form action={action} className="mt-8">
      <fieldset>
        <legend className="visually-hidden">Open times</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((s) => {
            const id = `${s.kind}|${s.starts_at}`;
            const full = s.spots_left < 1;
            return (
              <label
                key={id}
                className={`press flex items-center justify-between gap-4 px-4 py-3 ${full ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="slot"
                  value={id}
                  disabled={full}
                  onChange={() => setChosen(id)}
                  className="visually-hidden"
                />
                <span>
                  <span className="num block font-display text-xl text-ink">{formatTime(s.starts_at, timeZone)}</span>
                  <span className="text-sm text-muted">{s.title ?? KIND_LABEL[s.kind]}</span>
                </span>
                <span className="text-sm text-muted">
                  {full ? "Full" : s.kind === "group" ? `${s.spots_left} of ${s.capacity} places` : "Open"}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <input type="hidden" name="kind" value={selected?.kind ?? ""} />
      <input type="hidden" name="starts_at" value={selected?.starts_at ?? ""} />

      <label className="mt-8 block max-w-xl space-y-1.5">
        <span className="text-sm text-muted">Anything Tila should know? (optional)</span>
        <textarea
          name="note"
          rows={3}
          maxLength={500}
          className="w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30"
        />
      </label>

      {state.error && <p role="alert" className="mt-4 text-sm text-danger">{state.error}</p>}

      <button type="submit" disabled={!selected || pending} className="btn btn-solid mt-6">
        {pending ? "Booking…" : selected ? `Book ${formatTime(selected.starts_at, timeZone)}` : "Choose a time"}
      </button>
    </form>
  );
}
