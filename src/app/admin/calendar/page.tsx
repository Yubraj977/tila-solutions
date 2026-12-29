import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireProfile } from "@/lib/auth";
import { addDays, dayKey, formatDayKey, formatTime, KIND_LABEL, type Booking, type Slot, timeZoneLabel } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Calendar" };

type Row = Booking & { profiles: { full_name: string | null } | null };

/** Monday of the week containing a YYYY-MM-DD key. */
function weekStart(key: string) {
  const dow = new Date(`${key}T12:00:00Z`).getUTCDay();
  return addDays(key, -((dow + 6) % 7));
}

export default async function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  await connection();
  await requireProfile("admin");
  const { week } = await searchParams;
  const supabase = await createClient();

  const { data: settings } = await supabase.from("teacher_settings").select("timezone").single<{ timezone: string }>();
  const tz = settings?.timezone ?? "UTC";
  const today = dayKey(new Date(), tz);
  const start = weekStart(typeof week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(week) ? week : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  // A day either side, so time-zone edges are covered; filtered by local day below.
  const from = new Date(`${addDays(start, -1)}T00:00:00Z`).toISOString();
  const to = new Date(`${addDays(start, 8)}T00:00:00Z`).toISOString();
  const [{ data: bookings }, { data: slots }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, profiles(full_name)")
      .eq("status", "confirmed")
      .gte("starts_at", from)
      .lt("starts_at", to)
      .order("starts_at")
      .returns<Row[]>(),
    supabase.rpc("open_slots", { p_from: start, p_to: addDays(start, 6) }),
  ]);

  const byDay = new Map<string, Row[]>(days.map((d) => [d, []]));
  for (const b of bookings ?? []) byDay.get(dayKey(new Date(b.starts_at), tz))?.push(b);
  const openByDay = new Map<string, number>();
  for (const s of (slots ?? []) as Slot[]) {
    if (s.spots_left > 0) {
      const k = dayKey(new Date(s.starts_at), tz);
      openByDay.set(k, (openByDay.get(k) ?? 0) + 1);
    }
  }
  const total = (bookings ?? []).filter((b) => days.includes(dayKey(new Date(b.starts_at), tz))).length;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl font-light text-ink">Calendar</h1>
          <p className="mt-2 text-muted">
            Week of {formatDayKey(start, { day: "numeric", month: "long" })}: {total} {total === 1 ? "class" : "classes"}
          </p>
        </div>
        <nav aria-label="Weeks" className="flex items-center gap-5 text-sm">
          <Link href={`/admin/calendar?week=${addDays(start, -7)}`} className="link">
            Previous week
          </Link>
          {start !== weekStart(today) && (
            <Link href="/admin/calendar" className="link">
              This week
            </Link>
          )}
          <Link href={`/admin/calendar?week=${addDays(start, 7)}`} className="link">
            Next week
          </Link>
        </nav>
      </header>

      <div className="mt-10 grid gap-px overflow-hidden rounded-sm border border-rule bg-rule md:grid-cols-7">
        {days.map((d) => {
          const list = byDay.get(d) ?? [];
          const open = openByDay.get(d) ?? 0;
          const isToday = d === today;
          return (
            <section key={d} aria-label={formatDayKey(d, { weekday: "long", day: "numeric", month: "long" })} className="min-h-40 bg-paper p-3">
              <h2 className="flex items-baseline gap-2 font-sans text-sm text-muted">
                {formatDayKey(d, { weekday: "short" })}
                <span className={`num font-display text-xl ${isToday ? "text-accent underline underline-offset-4" : "text-ink"}`}>
                  {formatDayKey(d, { day: "numeric" })}
                </span>
                {isToday && <span className="visually-hidden">(today)</span>}
              </h2>
              <ul className="mt-3 space-y-2">
                {list.map((b) => (
                  <li key={b.id} className="stock px-3 py-2 text-sm" title={`${b.profiles?.full_name ?? "Student"}, ${b.title ?? KIND_LABEL[b.kind]}`}>
                    <span className="num block text-ink">{formatTime(b.starts_at, tz)}</span>
                    <span className="block truncate text-ink-2">{b.profiles?.full_name ?? "Student"}</span>
                    <span className="block truncate text-xs text-muted">{b.title ?? KIND_LABEL[b.kind]}</span>
                  </li>
                ))}
              </ul>
              {open > 0 && <p className="mt-3 text-xs text-muted">{open} open {open === 1 ? "time" : "times"}</p>}
            </section>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">
        Times in {timeZoneLabel(tz)}. Change your hours on the{" "}
        <Link href="/admin/schedule" className="link">
          schedule page
        </Link>
        .
      </p>
    </>
  );
}
