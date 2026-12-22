import Link from "next/link";
import { CalendarDays, Clock, GraduationCap, Wallet, type LucideIcon } from "lucide-react";
import { RevenueChart, type RevenuePoint } from "./revenue-chart";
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

  const since = new Date();
  since.setMonth(since.getMonth() - 5, 1);
  since.setHours(0, 0, 0, 0);
  const { data: paid } = await supabase
    .from("orders")
    .select("amount_cents, currency, reviewed_at, created_at")
    .eq("status", "paid")
    .gte("created_at", since.toISOString())
    .returns<{ amount_cents: number; currency: string; reviewed_at: string | null; created_at: string }[]>();
  const currency = paid?.[0]?.currency ?? "USD";
  const months: RevenuePoint[] = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(since.getFullYear(), since.getMonth() + i, 1);
    return { month: d.toLocaleString("en", { month: "short" }), amount: 0, key: d.getFullYear() * 12 + d.getMonth() } as RevenuePoint & { key: number };
  });
  for (const o of paid ?? []) {
    if (o.currency !== currency) continue;
    const d = new Date(o.reviewed_at ?? o.created_at);
    const m = (months as (RevenuePoint & { key: number })[]).find((x) => x.key === d.getFullYear() * 12 + d.getMonth());
    if (m) m.amount += o.amount_cents / 100;
  }
  const total = months.reduce((n, m) => n + m.amount, 0);

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Hello, {profile.full_name ?? "Tila"}</h1>
      <p className="mt-2 text-muted">
        {upcoming ?? 0} upcoming {upcoming === 1 ? "class" : "classes"} and {students ?? 0}{" "}
        {students === 1 ? "student" : "students"}.
      </p>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={CalendarDays} label="Upcoming classes" value={upcoming ?? 0} />
        <Stat icon={GraduationCap} label="Students" value={students ?? 0} />
        <Stat icon={Clock} label="Payments to review" value={waiting ?? 0} />
        <Stat icon={Wallet} label="Revenue, 6 months" value={`${currency} ${total.toLocaleString()}`} />
      </dl>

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
        <h2 className="font-display text-2xl font-normal text-ink">Revenue by month</h2>
        <div className="stock mt-6 p-4">
          <RevenueChart data={months.map(({ month, amount }) => ({ month, amount }))} currency={currency} />
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-normal text-ink">Next classes</h2>
          <Link href="/admin/calendar" className="link text-sm">
            Open calendar
          </Link>
        </div>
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

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | number }) {
  return (
    <div className="stock p-5">
      <Icon aria-hidden className="size-5 text-accent" />
      <dt className="mt-3 text-sm text-muted">{label}</dt>
      <dd className="num mt-1 font-display text-3xl font-light text-ink">{value}</dd>
    </div>
  );
}
