import Link from "next/link";
import { connection } from "next/server";
import { EmptyCard } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";
import { formatDay, formatTime, KIND_LABEL, type Booking } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function AdminHome() {
  await connection();
  const profile = await requireProfile("admin");
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [{ data: next }, { count: upcoming }, { count: students }, { count: rules }, { data: settings }, { count: waiting }] =
    await Promise.all([
      supabase
        .from("bookings")
        .select("*, profiles(full_name)")
        .eq("status", "confirmed")
        .gte("ends_at", now)
        .order("starts_at")
        .limit(5)
        .returns<(Booking & { profiles: { full_name: string | null } | null })[]>(),
      supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "confirmed").gte("ends_at", now),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("availability_rules").select("id", { count: "exact", head: true }),
      supabase.from("teacher_settings").select("timezone, meeting_url").single<{ timezone: string; meeting_url: string | null }>(),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ]);
  const tz = settings?.timezone ?? "UTC";

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Hello, {profile.full_name ?? "Tila"}</h1>
      <p className="mt-2 text-muted">
        {upcoming ?? 0} upcoming {upcoming === 1 ? "class" : "classes"} and {students ?? 0}{" "}
        {students === 1 ? "student" : "students"}.
      </p>

      {!!waiting && (
        <div className="stock mt-8 max-w-2xl p-8">
          <p className="font-display text-xl text-ink">
            {waiting} {waiting === 1 ? "payment is" : "payments are"} waiting for you
          </p>
          <p className="mt-2 text-ink-2">Check the reference in your account, then confirm to open the course.</p>
          <Link href="/admin/payments" className="btn mt-6">
            Review payments
          </Link>
        </div>
      )}

      {(!rules || !settings?.meeting_url) && (
        <div className="stock mt-8 max-w-2xl p-8">
          <p className="font-display text-xl text-ink">Finish setting up booking</p>
          <p className="mt-2 text-ink-2">
            {!rules
              ? "Add the hours you teach so students can book."
              : "Add your Zoom or Meet link so it goes out with every booking."}
          </p>
          <Link href="/admin/schedule" className="btn mt-6">
            Open schedule
          </Link>
        </div>
      )}

      <section className="mt-12">
        <h2 className="font-display text-2xl font-normal text-ink">Next classes</h2>
        {next?.length ? (
          <ul className="ruled mt-6">
            {next.map((b) => (
              <li key={b.id} className="flex flex-wrap justify-between gap-2 py-4">
                <span className="text-ink">
                  {formatDay(b.starts_at, tz)}, {formatTime(b.starts_at, tz)}
                </span>
                <span className="text-ink-2">
                  {b.profiles?.full_name ?? "Student"} · {b.title ?? KIND_LABEL[b.kind]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 max-w-md">
            <EmptyCard title="No classes booked yet" body="Bookings show up here as soon as a student picks a time." />
          </div>
        )}
      </section>
    </>
  );
}
