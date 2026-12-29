"use client";

import { useSyncExternalStore } from "react";

const KINDS = [
  { value: "one-to-one", label: "One-to-one" },
  { value: "group", label: "Small group" },
] as const;

type Day = { iso: string; weekday: string; day: number };

let cached: { key: string; days: Day[] } | null = null;

// Dates depend on the visitor's clock, so they are read in the browser only.
function nextDays(count: number): Day[] {
  const today = new Date();
  const key = today.toDateString();
  if (cached?.key === key) return cached.days;
  const days = Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      day: d.getDate(),
    };
  });
  cached = { key, days };
  return days;
}

const noopSubscribe = () => () => {};

/** The hero's booking card: choose a day and a kind of class, then see Tila's open times. */
export function BookingCard() {
  const days = useSyncExternalStore(noopSubscribe, () => nextDays(7), () => null);

  return (
    <form action="/login" method="get" className="stock w-full max-w-md p-8 sm:p-10">
      <input type="hidden" name="next" value="/student/book" />
      <p className="font-display text-2xl text-ink">Book a class</p>

      <fieldset className="mt-6">
        <legend className="text-sm text-muted">Day</legend>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {days === null &&
            Array.from({ length: 7 }, (_, i) => (
              <span key={i} aria-hidden className="press h-[58px] opacity-60" />
            ))}
          {days?.map((d, i) => (
            <label key={d.iso} className="press flex flex-col items-center py-2 text-center">
              <input
                type="radio"
                name="day"
                value={d.iso}
                defaultChecked={i === 0}
                className="visually-hidden"
              />
              <span className="text-xs">{d.weekday}</span>
              <span className="num font-display text-lg leading-tight">{d.day}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm text-muted">Kind of class</legend>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {KINDS.map((k, i) => (
            <label key={k.value} className="press px-3 py-2.5 text-center text-sm">
              <input
                type="radio"
                name="kind"
                value={k.value}
                defaultChecked={i === 0}
                className="visually-hidden"
              />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn btn-solid mt-8 w-full">
        See open times
      </button>
    </form>
  );
}
