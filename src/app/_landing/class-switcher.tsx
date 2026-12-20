"use client";

import { useState } from "react";

const WAYS = [
  {
    id: "one-to-one",
    label: "One-to-one",
    title: "A lesson built around you",
    body: "You and Tila on a video call. You bring the questions, the homework or the exam coming up, and the hour goes where you need it.",
    detail: "Booked by the hour, at a time you choose.",
  },
  {
    id: "group",
    label: "Small group",
    title: "Learn alongside others",
    body: "A live class with a few students working through the same topic. You can ask questions as you go, and hear other people's.",
    detail: "Fixed weekly times. Join one class or a whole term.",
  },
  {
    id: "courses",
    label: "Recorded courses",
    title: "Lessons you can replay",
    body: "Recorded lessons with notes, worksheets and homework, in the order Tila teaches them. Watch at your own pace and come back to anything.",
    detail: "Yours to keep once you enroll.",
  },
] as const;

export function ClassSwitcher() {
  const [active, setActive] = useState<(typeof WAYS)[number]["id"]>("one-to-one");
  const way = WAYS.find((w) => w.id === active)!;

  return (
    <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-[var(--gap-columns)]">
      <div role="tablist" aria-label="Ways to learn" className="ruled flex flex-col">
        {WAYS.map((w) => (
          <button
            key={w.id}
            role="tab"
            id={`tab-${w.id}`}
            aria-selected={w.id === active}
            aria-controls="way-panel"
            onClick={() => setActive(w.id)}
            className="group flex items-center justify-between py-5 text-left font-display text-2xl text-muted transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-selected:text-ink"
          >
            {w.label}
            <span
              aria-hidden
              className="h-px w-10 bg-ink opacity-0 transition-opacity duration-200 group-aria-selected:opacity-100"
            />
          </button>
        ))}
      </div>

      <div id="way-panel" role="tabpanel" aria-labelledby={`tab-${way.id}`} className="border-t border-ink pt-8">
        <h3 className="font-display text-[length:var(--text-display-s)] font-light leading-[1.05] text-ink">
          {way.title}
        </h3>
        <p className="lead mt-6 text-ink-2">{way.body}</p>
        <p className="mt-6 text-sm text-muted">{way.detail}</p>
      </div>
    </div>
  );
}
