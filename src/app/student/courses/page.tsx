import Link from "next/link";
import { connection } from "next/server";
import { enrollFree } from "./actions";
import { requireProfile } from "@/lib/auth";
import { formatPrice, type Course } from "@/lib/courses";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function StudentCoursesPage({ searchParams }: PageProps<"/student/courses">) {
  await connection();
  const profile = await requireProfile("student");
  const { error } = await searchParams;
  const supabase = await createClient();

  const [{ data: courses }, { data: counts }, { data: mine }, { data: pendingOrders }, { data: progress }] = await Promise.all([
    supabase.from("courses").select("*").eq("published", true).order("created_at").returns<Course[]>(),
    supabase.rpc("course_lesson_counts"),
    supabase.from("enrollments").select("course_id").eq("student_id", profile.id),
    supabase.from("orders").select("course_id").eq("status", "pending"),
    supabase.from("lesson_progress").select("course_id").eq("student_id", profile.id),
  ]);
  const doneCount = new Map<string, number>();
  for (const p of progress ?? []) doneCount.set(p.course_id, (doneCount.get(p.course_id) ?? 0) + 1);
  const awaiting = new Set((pendingOrders ?? []).map((o) => o.course_id));
  const lessonCount = new Map<string, number>(((counts ?? []) as { course_id: string; lessons: number }[]).map((c) => [c.course_id, c.lessons]));
  const enrolled = new Set((mine ?? []).map((e) => e.course_id));
  const sorted = [...(courses ?? [])].sort((a, b) => Number(enrolled.has(b.id)) - Number(enrolled.has(a.id)));

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Courses</h1>
      <p className="mt-2 text-muted">Recorded lessons, notes and worksheets from Tila.</p>
      {typeof error === "string" && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}

      {sorted.length ? (
        <ul className="ruled mt-10">
          {sorted.map((c) => {
            const isMine = enrolled.has(c.id);
            return (
              <li key={c.id} className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div>
                  <h2 className="font-display text-2xl font-normal text-ink">{c.title}</h2>
                  {c.summary && <p className="mt-1 max-w-2xl text-ink-2">{c.summary}</p>}
                  <p className="mt-2 text-sm text-muted">
                    {lessonCount.get(c.id) ?? 0} {lessonCount.get(c.id) === 1 ? "lesson" : "lessons"}{isMine ? `, ${doneCount.get(c.id) ?? 0} done` : `, ${formatPrice(c)}`}
                  </p>
                </div>
                {isMine ? (
                  <Link href={`/student/courses/${c.id}`} className="btn min-h-11" aria-label={`Open ${c.title}`}>
                    Open course
                  </Link>
                ) : c.price_cents == null ? (
                  <form action={enrollFree}>
                    <input type="hidden" name="course_id" value={c.id} />
                    <button className="btn min-h-11" aria-label={`Join ${c.title} for free`}>
                      Join for free
                    </button>
                  </form>
                ) : awaiting.has(c.id) ? (
                  <Link href="/student/payments" className="link text-sm">
                    Payment waiting for Tila
                  </Link>
                ) : (
                  <Link href={`/student/courses/${c.id}/buy`} className="btn min-h-11" aria-label={`Buy ${c.title} for ${formatPrice(c)}`}>
                    Buy for {formatPrice(c)}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-10 text-ink-2">Tila hasn’t published a course yet.</p>
      )}
    </>
  );
}
