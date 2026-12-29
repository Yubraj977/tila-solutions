import type { Metadata } from "next";
import { connection } from "next/server";
import { adminCancelBooking, deleteRule, unblockDay } from "../actions";
import { BlockDayForm, RuleForm, SettingsForm } from "./forms";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { dayKey, formatDayKey, formatTime, KIND_LABEL, WEEKDAYS, type Booking, type ClassKind, type TeacherSettings } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Schedule" };

type Rule = {
  id: number;
  weekday: number;
  start_time: string;
  end_time: string;
  kind: ClassKind;
  slot_minutes: number;
  capacity: number;
  title: string | null;
};

type BookingRow = Booking & { profiles: { full_name: string | null } | null };

export default async function SchedulePage() {
  await connection();
  await requireProfile("admin");
  const supabase = await createClient();

  const [{ data: settings }, { data: rules }, { data: blocked }, { data: bookings }] = await Promise.all([
    supabase.from("teacher_settings").select("timezone, meeting_url, min_notice_hours, booking_window_days").single<TeacherSettings>(),
    supabase.from("availability_rules").select("*").order("weekday").order("start_time").returns<Rule[]>(),
    supabase.from("blocked_days").select("*").gte("day", new Date().toISOString().slice(0, 10)).order("day"),
    supabase
      .from("bookings")
      .select("*, profiles(full_name)")
      .eq("status", "confirmed")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .limit(100)
      .returns<BookingRow[]>(),
  ]);
  const tz = settings?.timezone ?? "UTC";

  const byDay = new Map<string, BookingRow[]>();
  for (const b of bookings ?? []) {
    const key = dayKey(new Date(b.starts_at), tz);
    byDay.set(key, [...(byDay.get(key) ?? []), b]);
  }

  return (
    <div className="space-y-16">
      <header>
        <h1 className="font-display text-4xl font-light text-ink">Schedule</h1>
        <p className="mt-2 text-muted">Set the hours you teach. Students can only book inside them.</p>
      </header>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Upcoming classes</h2>
        {byDay.size === 0 ? (
          <p className="mt-4 text-ink-2">No classes booked yet.</p>
        ) : (
          <div className="mt-6 space-y-8">
            {[...byDay].map(([day, list]) => (
              <div key={day}>
                <h3 className="text-sm text-muted">{formatDayKey(day, { weekday: "long", day: "numeric", month: "long" })}</h3>
                <ul className="ruled mt-2">
                  {list.map((b) => (
                    <li key={b.id} className="grid gap-2 py-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center">
                      <span className="num font-display text-lg text-ink">{formatTime(b.starts_at, tz)}</span>
                      <span>
                        <span className="text-ink">{b.profiles?.full_name ?? "Student"}</span>
                        <span className="text-sm text-muted"> · {b.title ?? KIND_LABEL[b.kind]}</span>
                        {b.student_note && <span className="block text-sm text-ink-2">“{b.student_note}”</span>}
                      </span>
                      <ConfirmForm
                        action={adminCancelBooking}
                        message={`Cancel ${b.profiles?.full_name ?? "this student"}’s class at ${formatTime(b.starts_at, tz)}? It leaves their timetable and the time opens up again.`}
                      >
                        <input type="hidden" name="id" value={b.id} />
                        <button className="link text-sm" aria-label={`Cancel ${b.profiles?.full_name ?? "student"}’s class at ${formatTime(b.starts_at, tz)}`}>
                          Cancel
                        </button>
                      </ConfirmForm>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Weekly hours</h2>
        {rules?.length ? (
          <ul className="ruled mt-6">
            {rules.map((r) => (
              <li key={r.id} className="grid gap-2 py-4 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-center">
                <span className="text-ink">{WEEKDAYS[r.weekday]}</span>
                <span className="text-ink-2">
                  {r.start_time.slice(0, 5)} to {r.end_time.slice(0, 5)}, {r.slot_minutes}-minute{" "}
                  {r.kind === "group" ? `${r.title ?? "group"} classes, ${r.capacity} places` : "one-to-one lessons"}
                </span>
                <ConfirmForm
                  action={deleteRule}
                  message={`Remove ${WEEKDAYS[r.weekday]} ${r.start_time.slice(0, 5)} to ${r.end_time.slice(0, 5)}? Students won’t be able to book new times from this rule. Classes already booked stay.`}
                >
                  <input type="hidden" name="id" value={r.id} />
                  <button className="link text-sm" aria-label={`Remove ${WEEKDAYS[r.weekday]} ${r.start_time.slice(0, 5)} hours`}>
                    Remove
                  </button>
                </ConfirmForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">You haven’t added any hours yet, so students can’t book. Add your first below.</p>
        )}
        <div className="stock mt-8 p-8">
          <h3 className="font-display text-xl text-ink">Add hours</h3>
          <div className="mt-5">
            <RuleForm />
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Days off</h2>
        {!!blocked?.length && (
          <ul className="ruled mt-6">
            {blocked.map((b: { day: string; reason: string | null }) => (
              <li key={b.day} className="flex items-center justify-between gap-4 py-4">
                <span className="text-ink">
                  {formatDayKey(b.day, { weekday: "long", day: "numeric", month: "long" })}
                  {b.reason && <span className="text-sm text-muted"> · {b.reason}</span>}
                </span>
                <ConfirmForm
                  action={unblockDay}
                  message={`Reopen ${formatDayKey(b.day, { weekday: "long", day: "numeric", month: "long" })}? Students will be able to book classes on that day again.`}
                >
                  <input type="hidden" name="day" value={b.day} />
                  <button
                    className="link text-sm"
                    aria-label={`Remove day off ${formatDayKey(b.day, { weekday: "long", day: "numeric", month: "long" })}`}
                  >
                    Remove
                  </button>
                </ConfirmForm>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6">
          <BlockDayForm />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Booking settings</h2>
        <div className="mt-6">{settings && <SettingsForm settings={settings} />}</div>
      </section>
    </div>
  );
}
