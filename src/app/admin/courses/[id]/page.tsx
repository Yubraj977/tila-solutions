import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { deleteLesson, deleteMaterial, moveLesson, unenrollStudent } from "../actions";
import { DeleteCourseForm } from "./delete-course-form";
import { CourseDetailsForm, EnrollForm, LessonForm, UploadForm } from "../forms";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { formatSize, type Course, type Lesson, type Material } from "@/lib/courses";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Edit course" };

export default async function AdminCoursePage({ params }: PageProps<"/admin/courses/[id]">) {
  await connection();
  await requireProfile("admin");
  const { id } = await params;
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: lessons }, { data: materials }, { data: enrollments }, { data: students }] = await Promise.all([
    supabase.from("lessons").select("*").eq("course_id", id).order("position").returns<Lesson[]>(),
    supabase.from("materials").select("*").eq("course_id", id).order("created_at").returns<Material[]>(),
    supabase
      .from("enrollments")
      .select("student_id, profiles(full_name)")
      .eq("course_id", id)
      .returns<{ student_id: string; profiles: { full_name: string | null } | null }[]>(),
    supabase.from("profiles").select("id, full_name").eq("role", "student").order("full_name"),
  ]);
  const enrolledIds = new Set((enrollments ?? []).map((e) => e.student_id));
  const lessonTitle = new Map((lessons ?? []).map((l) => [l.id, `${l.position}. ${l.title}`]));

  return (
    <div className="space-y-16">
      <header>
        <Link href="/admin/courses" className="link text-sm">
          All courses
        </Link>
        <h1 className="mt-4 font-display text-4xl font-light text-ink">{course.title}</h1>
      </header>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Details</h2>
        <div className="mt-6">
          <CourseDetailsForm course={course} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Lessons</h2>
        {lessons?.length ? (
          <ol className="ruled mt-6">
            {lessons.map((l, i) => (
              <li key={l.id} className="py-4">
                <div className="grid gap-2 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center">
                  <span className="num font-display text-lg text-muted">{l.position}</span>
                  <span>
                    <span className="text-ink">{l.title}</span>
                    <span className="block text-sm text-muted">
                      {[l.video_url && "Video", l.body && "Notes"].filter(Boolean).join(" and ") || "No content yet"}
                    </span>
                  </span>
                  <span className="flex gap-4 text-sm">
                    {(["up", "down"] as const).map((dir) => (
                      <form key={dir} action={moveLesson}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="course_id" value={id} />
                        <input type="hidden" name="dir" value={dir} />
                        <button
                          className="link disabled:opacity-40 disabled:no-underline"
                          disabled={dir === "up" ? i === 0 : i === lessons.length - 1}
                        >
                          {dir === "up" ? "Move up" : "Move down"}
                        </button>
                      </form>
                    ))}
                    <ConfirmForm action={deleteLesson} message={`Remove the lesson “${l.title}”? This can’t be undone.`}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="course_id" value={id} />
                      <button className="link" aria-label={`Remove lesson ${l.title}`}>
                        Remove
                      </button>
                    </ConfirmForm>
                  </span>
                </div>
                <details className="group mt-2 sm:ml-12">
                  <summary className="link w-fit cursor-pointer list-none text-sm [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Edit lesson</span>
                    <span className="hidden group-open:inline">Close</span>
                  </summary>
                  <div className="mt-4 max-w-2xl">
                    <LessonForm courseId={id} lesson={l} />
                  </div>
                </details>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-ink-2">No lessons yet.</p>
        )}
        <div className="stock mt-8 p-8">
          <h3 className="font-display text-xl text-ink">Add a lesson</h3>
          <div className="mt-5">
            <LessonForm courseId={id} />
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Materials</h2>
        {materials?.length ? (
          <ul className="ruled mt-6">
            {materials.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <span>
                  <span className="text-ink">{m.title}</span>
                  <span className="block text-sm text-muted">
                    {(m.lesson_id && lessonTitle.get(m.lesson_id)) || "Whole course"}
                    {m.size_bytes ? `, ${formatSize(m.size_bytes)}` : ""}
                  </span>
                </span>
                <ConfirmForm action={deleteMaterial} message="Delete this file? Students will no longer be able to download it.">
                  <input type="hidden" name="file_path" value={m.file_path} />
                  <input type="hidden" name="course_id" value={id} />
                  <button className="link text-sm">Delete</button>
                </ConfirmForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">No files yet.</p>
        )}
        <div className="stock mt-8 p-8">
          <h3 className="font-display text-xl text-ink">Upload a file</h3>
          <div className="mt-5">
            <UploadForm courseId={id} lessons={lessons ?? []} />
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Students</h2>
        {enrollments?.length ? (
          <ul className="ruled mt-6">
            {enrollments.map((e) => (
              <li key={e.student_id} className="flex items-center justify-between gap-4 py-4">
                <span className="text-ink">{e.profiles?.full_name ?? "Unnamed student"}</span>
                <ConfirmForm
                  action={unenrollStudent}
                  message={`Remove ${e.profiles?.full_name ?? "this student"} from this course? They will lose access.`}
                >
                  <input type="hidden" name="course_id" value={id} />
                  <input type="hidden" name="student_id" value={e.student_id} />
                  <button className="link text-sm" aria-label={`Remove ${e.profiles?.full_name ?? "student"} from this course`}>
                    Remove
                  </button>
                </ConfirmForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">No one is enrolled yet.</p>
        )}
        <div className="mt-6">
          <EnrollForm courseId={id} students={(students ?? []).filter((s) => !enrolledIds.has(s.id))} />
        </div>
      </section>

      <section className="border-t border-rule pt-8">
        <DeleteCourseForm id={id} title={course.title} />
      </section>
    </div>
  );
}
