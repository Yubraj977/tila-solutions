import Link from "next/link";
import { connection } from "next/server";
import { cancelBooking } from "./actions";
import { EmptyCard } from "@/components/app-shell";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { formatDay, formatTime, KIND_LABEL, type Booking } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function StudentHome({ searchParams }: PageProps<"/student">) {
  await connection();
  const profile = await requireProfile("student");
  const { booked } = await searchParams;
  const supabase = await createClient();

  const [{ data: bookings }, { data: settings }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .eq("status", "confirmed")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .returns<Booking[]>(),
    supabase.from("teacher_settings").select("timezone").single<{ timezone: string }>(),
  ]);
  const tz = settings?.timezone ?? "UTC";
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Hi{firstName ? `, ${firstName}` : ""}</h1>
      {booked && (
        <p role="status" className="mt-4 text-ink">
          You’re booked. A confirmation is on its way to your email.
        </p>
      )}

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-normal text-ink">Upcoming classes</h2>
          <Link href="/student/book" className="link text-sm">
            Book another
          </Link>
        </div>

        {!!bookings?.length && <p className="mt-2 text-sm text-muted">Times are shown in {tz.replace("_", " ")} time.</p>}

        {!bookings?.length ? (
          <div className="mt-6 max-w-xl">
            <EmptyCard title="Nothing booked yet" body="Pick a time that suits you and it will show up here." />
            <Link href="/student/book" className="btn mt-6">
              Book a class
            </Link>
          </div>
        ) : (
          <ul className="ruled mt-6">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div>
                  <p className="font-display text-xl text-ink">
                    {formatDay(b.starts_at, tz)}, {formatTime(b.starts_at, tz)}
                  </p>
                  <p className="text-sm text-muted">{b.title ?? KIND_LABEL[b.kind]}</p>
                </div>
                <div className="flex items-center gap-5">
                  {b.meeting_url ? (
                    <a href={b.meeting_url} target="_blank" rel="noreferrer" className="btn min-h-11">
                      Join class<span className="visually-hidden"> on {formatDay(b.starts_at, tz)} (opens in a new tab)</span>
                    </a>
                  ) : (
                    <span className="text-sm text-muted">Video link coming</span>
                  )}
                  <ConfirmForm action={cancelBooking} message="Cancel this class? You can book another time afterwards.">
                    <input type="hidden" name="id" value={b.id} />
                    <button className="link text-sm" aria-label={`Cancel class on ${formatDay(b.starts_at, tz)} at ${formatTime(b.starts_at, tz)}`}>
                      Cancel
                    </button>
                  </ConfirmForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
