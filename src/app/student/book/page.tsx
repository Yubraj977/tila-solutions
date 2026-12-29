import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { SlotPicker } from "./slot-picker";
import { addDays, dayKey, formatDayKey, isClassKind, KIND_LABEL, type ClassKind, type Slot, type TeacherSettings, timeZoneLabel } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Book a class" };

export default async function BookPage({ searchParams }: PageProps<"/student/book">) {
  await connection();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("teacher_settings")
    .select("timezone, meeting_url, min_notice_hours, booking_window_days")
    .single<TeacherSettings>();
  const tz = settings?.timezone ?? "UTC";
  const today = dayKey(new Date(), tz);
  const lastDay = addDays(today, (settings?.booking_window_days ?? 21) - 1);

  const { data } = await supabase.rpc("open_slots", { p_from: today, p_to: lastDay });
  const all = (data ?? []) as Slot[];

  const kindParam = params.kind === "group" ? "group" : params.kind === "one-to-one" ? "one_to_one" : params.kind;
  const kind: ClassKind | "all" = isClassKind(kindParam) ? kindParam : "all";
  const slots = kind === "all" ? all : all.filter((s) => s.kind === kind);

  const byDay = new Map<string, Slot[]>();
  for (const s of slots) {
    const key = dayKey(new Date(s.starts_at), tz);
    byDay.set(key, [...(byDay.get(key) ?? []), s]);
  }
  const days = [...byDay.keys()];
  const wanted = typeof params.day === "string" ? params.day : undefined;
  const day = wanted && byDay.has(wanted) ? wanted : (days.find((d) => wanted && d >= wanted) ?? days[0]);

  const href = (next: { day?: string; kind?: string }) => {
    const q = new URLSearchParams();
    const k = next.kind ?? (kind === "all" ? undefined : kind);
    if (k && k !== "all") q.set("kind", k);
    if (next.day ?? day) q.set("day", (next.day ?? day)!);
    return `/student/book?${q}`;
  };

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Book a class</h1>
      <p className="mt-2 text-muted">Times are shown in Tila’s time zone, {timeZoneLabel(tz)}.</p>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Kind of class">
        {(["all", "one_to_one", "group"] as const).map((k) => (
          <Link
            key={k}
            href={href({ kind: k })}
            aria-current={kind === k ? "true" : undefined}
            className="press px-4 py-2 text-sm no-underline aria-[current=true]:border-ink aria-[current=true]:text-ink aria-[current=true]:shadow-[0_0_0_1px_var(--color-ink)]"
          >
            {k === "all" ? "All classes" : KIND_LABEL[k]}
          </Link>
        ))}
      </div>

      {days.length === 0 ? (
        <div className="stock mt-10 max-w-xl p-8">
          {kind !== "all" && all.length > 0 ? (
            <>
              <p className="font-display text-2xl text-ink">No {KIND_LABEL[kind].toLowerCase()} times open</p>
              <p className="mt-2 text-ink-2">Other kinds of class do have open times.</p>
              <Link href={href({ kind: "all" })} className="btn mt-6">
                Show all classes
              </Link>
            </>
          ) : (
            <>
              <p className="font-display text-2xl text-ink">No open times right now</p>
              <p className="mt-2 text-ink-2">Tila hasn’t opened any times for the next few weeks yet. Check back soon.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <nav aria-label="Days" className="mt-8 flex gap-2 overflow-x-auto pb-2">
            {days.map((d) => (
              <Link
                key={d}
                href={href({ day: d })}
                aria-current={d === day ? "date" : undefined}
                className="press flex min-w-16 flex-col items-center px-3 py-2 no-underline aria-[current=date]:border-ink aria-[current=date]:text-ink aria-[current=date]:shadow-[0_0_0_1px_var(--color-ink)]"
              >
                <span className="text-xs">{formatDayKey(d, { weekday: "short" })}</span>
                <span className="num font-display text-lg leading-tight">{formatDayKey(d, { day: "numeric" })}</span>
                <span className="text-xs text-muted">{formatDayKey(d, { month: "short" })}</span>
              </Link>
            ))}
          </nav>

          <h2 className="mt-10 font-display text-2xl font-normal text-ink">
            {formatDayKey(day!, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <SlotPicker key={`${day}-${kind}`} slots={byDay.get(day!) ?? []} timeZone={tz} />
        </>
      )}
    </>
  );
}
