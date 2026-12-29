import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { cancelBooking } from "./actions";
import { EmptyCard } from "@/components/app-shell";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { formatDay, formatTime, KIND_LABEL, timeZoneLabel, type Booking } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Home" };

export default async function StudentHome({ searchParams }: PageProps<"/student">) {
  await connection();
  const profile = await requireProfile("student");
  const { booked } = await searchParams;
  const supabase = await createClient();

  const [{ data: bookings }, { data: settings }, { data: enrolled }, { data: counts }, { data: progress }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .eq("status", "confirmed")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at")
      .returns<Booking[]>(),
    supabase.from("teacher_settings").select("timezone").single<{ timezone: string }>(),
    supabase
      .from("enrollments")
      .select("created_at, courses(id, title)")
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false })
      .returns<{ courses: { id: string; title: string } | null }[]>(),
    supabase.rpc("course_lesson_counts"),
    supabase.from("lesson_progress").select("course_id").eq("student_id", profile.id),
  ]);
  const lessonCount = new Map(((counts ?? []) as { course_id: string; lessons: number }[]).map((c) => [c.course_id, c.lessons]));
  const doneCount = new Map<string, number>();
  for (const p of progress ?? []) doneCount.set(p.course_id, (doneCount.get(p.course_id) ?? 0) + 1);
  const courses = (enrolled ?? []).flatMap((e) => (e.courses ? [e.courses] : []));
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
          {!!bookings?.length && (
            <Link href="/student/book" className="link text-sm">
              Book another
            </Link>
          )}
        </div>

        {!!bookings?.length && <p className="mt-2 text-sm text-muted">Times are shown in {timeZoneLabel(tz)}.</p>}

        {!bookings?.length ? (
          <div className="mt-6 max-w-xl">
            <EmptyCard
              title="Nothing booked yet"
              body="Pick a time that suits you and it will show up here."
              action={{ href: "/student/book", label: "Book a class" }}
            />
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
                    <a href={b.meeting_url} target="_blank" rel="noreferrer" className="btn btn-solid min-h-11">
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

      <section className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-normal text-ink">Your courses</h2>
          <Link href="/student/courses" className="link text-sm">
            {courses.length ? "All courses" : "Browse courses"}
          </Link>
        </div>
        {courses.length ? (
          <ul className="ruled mt-6">
            {courses.map((c) => {
              const total = lessonCount.get(c.id) ?? 0;
              const done = Math.min(doneCount.get(c.id) ?? 0, total);
              return (
                <li key={c.id} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-center sm:gap-8">
                  <p className="font-display text-xl text-ink">{c.title}</p>
                  {total > 0 ? (
                    <div>
                      <p className="text-sm text-muted">
                        {done === total ? "Finished" : `${done} of ${total} ${total === 1 ? "lesson" : "lessons"} done`}
                      </p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-3" aria-hidden>
                        <div className="h-full bg-accent" style={{ width: `${(done / total) * 100}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">Lessons coming soon</p>
                  )}
                  <Link href={`/student/courses/${c.id}`} className="btn min-h-11" aria-label={`${done ? "Continue" : "Start"} ${c.title}`}>
                    {done ? "Continue" : "Start"}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">Courses you join or buy show up here, with how far you’ve got.</p>
        )}
      </section>
    </>
  );
}
