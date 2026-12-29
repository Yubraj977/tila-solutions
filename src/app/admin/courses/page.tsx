import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { NewCourseForm } from "./forms";
import { requireProfile } from "@/lib/auth";
import { formatPrice, type Course } from "@/lib/courses";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Courses" };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function AdminCoursesPage({ searchParams }: PageProps<"/admin/courses">) {
  await connection();
  await requireProfile("admin");
  const { notice } = await searchParams;
  const supabase = await createClient();
  const [{ data: courses }, { data: counts }, { data: enrolled }] = await Promise.all([
    supabase.from("courses").select("*").order("created_at", { ascending: false }).returns<Course[]>(),
    supabase.rpc("course_lesson_counts"),
    supabase.from("enrollments").select("course_id"),
  ]);
  const lessonCount = new Map<string, number>(((counts ?? []) as { course_id: string; lessons: number }[]).map((c) => [c.course_id, c.lessons]));
  const studentCount = new Map<string, number>();
  for (const e of enrolled ?? []) studentCount.set(e.course_id, (studentCount.get(e.course_id) ?? 0) + 1);

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-light text-ink">Courses</h1>
        <p className="mt-2 text-muted">Recorded lessons and materials students can come back to.</p>
        {notice === "unpublished" && (
          <p role="status" className="mt-4 text-ink">
            Students have paid for that course, so it was unpublished instead of deleted. Their access stays.
          </p>
        )}
      </header>

      <div className="stock p-8">
        <NewCourseForm />
      </div>

      {courses?.length ? (
        <ul className="ruled">
          {courses.map((c) => (
            <li key={c.id} className="grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <Link href={`/admin/courses/${c.id}`} className="link font-display text-xl">
                  {c.title}
                </Link>
                <p className="text-sm text-muted">
                  {c.published ? "Published" : "Draft"}, {plural(lessonCount.get(c.id) ?? 0, "lesson")},{" "}
                  {plural(studentCount.get(c.id) ?? 0, "student")}, {formatPrice(c)}
                </p>
              </div>
              <Link href={`/admin/courses/${c.id}`} className="btn min-h-11" aria-label={`Edit ${c.title}`}>
                Edit
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-2">No courses yet. Create your first one above.</p>
      )}
    </div>
  );
}
