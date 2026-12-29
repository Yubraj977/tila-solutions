import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Markdown from "react-markdown";
import { toggleLessonDone } from "../actions";
import { requireProfile } from "@/lib/auth";
import { embedUrl, formatSize, type Course, type Lesson, type Material } from "@/lib/courses";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Course" };

export default async function StudentCoursePage({ params, searchParams }: PageProps<"/student/courses/[id]">) {
  await connection();
  const profile = await requireProfile("student");
  const { id } = await params;
  const { lesson: lessonParam } = await searchParams;
  const supabase = await createClient();

  const [{ data: course }, { data: enrollment }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>(),
    supabase.from("enrollments").select("course_id").eq("course_id", id).eq("student_id", profile.id).maybeSingle(),
  ]);
  if (!course) notFound();
  if (!enrollment) {
    return (
      <div className="stock max-w-xl p-8">
        <h1 className="font-display text-2xl text-ink">{course.title}</h1>
        <p className="mt-2 text-ink-2">You’re not enrolled in this course yet.</p>
        <Link href="/student/courses" className="btn mt-6">
          See courses
        </Link>
      </div>
    );
  }

  const [{ data: lessons }, { data: materials }, { data: progress }] = await Promise.all([
    supabase.from("lessons").select("*").eq("course_id", id).order("position").returns<Lesson[]>(),
    supabase.from("materials").select("*").eq("course_id", id).order("created_at").returns<Material[]>(),
    supabase.from("lesson_progress").select("lesson_id").eq("course_id", id).eq("student_id", profile.id),
  ]);
  const done = new Set((progress ?? []).map((p) => p.lesson_id));
  const total = lessons?.length ?? 0;
  const doneCount = (lessons ?? []).filter((l) => done.has(l.id)).length;
  const currentIndex = Math.max(0, lessons?.findIndex((l) => l.id === lessonParam) ?? 0);
  const current = lessons?.[currentIndex];
  const nextLesson = lessons?.[currentIndex + 1];
  const files = (materials ?? []).filter((m) => !m.lesson_id || m.lesson_id === current?.id);

  // Short-lived download links; the bucket is private.
  const { data: signed } = files.length
    ? await supabase.storage.from("materials").createSignedUrls(files.map((f) => f.file_path), 60 * 60, { download: true })
    : { data: [] };
  const urlFor = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const player = embedUrl(current?.video_url ?? null);

  return (
    <>
      <Link href="/student/courses" className="link text-sm">
        All courses
      </Link>
      <h1 className="mt-4 font-display text-4xl font-light text-ink">{course.title}</h1>
      {total > 0 && (
        <div className="mt-4 max-w-sm">
          <p className="text-sm text-muted">
            {doneCount === total ? "All lessons done. Well done!" : `${doneCount} of ${total} ${total === 1 ? "lesson" : "lessons"} done`}
          </p>
          <div
            role="progressbar"
            aria-label="Course progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={doneCount}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-3"
          >
            <div className="h-full bg-accent" style={{ width: `${(doneCount / total) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <nav aria-label="Lessons">
          {lessons?.length ? (
            <ol className="ruled">
              {lessons.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/student/courses/${id}?lesson=${l.id}`}
                    aria-current={l.id === current?.id ? "page" : undefined}
                    className="group flex gap-4 py-4 text-ink-2 no-underline hover:text-ink aria-[current=page]:text-ink"
                  >
                    <span className="num w-6 font-display text-muted">{l.position}</span>
                    <span className="group-aria-[current=page]:underline group-aria-[current=page]:underline-offset-4">{l.title}</span>
                    {done.has(l.id) && (
                      <span className="ml-auto text-accent" aria-label="done">
                        ✓
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-ink-2">Lessons are on their way.</p>
          )}
        </nav>

        <article>
          {current ? (
            <>
              <h2 className="font-display text-3xl font-light text-ink">{current.title}</h2>
              {player ? (
                <div className="mt-6 aspect-video overflow-hidden rounded-sm bg-paper-3">
                  <iframe
                    src={player}
                    title={current.title}
                    className="size-full"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : current.video_url ? (
                <a href={current.video_url} target="_blank" rel="noreferrer" className="btn mt-6">
                  Watch the video
                </a>
              ) : null}
              {current.body && (
                <div className="lesson-body mt-6 max-w-[65ch] text-ink-2">
                  <Markdown>{current.body}</Markdown>
                </div>
              )}
              <form action={toggleLessonDone} className="mt-8 flex flex-wrap items-center gap-4">
                <input type="hidden" name="course_id" value={id} />
                <input type="hidden" name="lesson_id" value={current.id} />
                <input type="hidden" name="next_lesson_id" value={nextLesson?.id ?? ""} />
                {done.has(current.id) ? (
                  <>
                    <input type="hidden" name="done" value="1" />
                    <span className="text-ink">✓ Done</span>
                    <button className="link text-sm">Mark as not done</button>
                  </>
                ) : (
                  <button className="btn btn-solid min-h-11">{nextLesson ? "Mark as done, next lesson" : "Mark as done"}</button>
                )}
              </form>
            </>
          ) : null}

          {files.length > 0 && (
            <section className="mt-10">
              <h3 className="font-display text-xl text-ink">Materials</h3>
              <ul className="ruled mt-4">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-4 py-3">
                    <span className="text-ink">
                      {f.title}
                      {f.size_bytes ? <span className="text-sm text-muted">, {formatSize(f.size_bytes)}</span> : null}
                    </span>
                    {urlFor.get(f.file_path) && (
                      <a href={urlFor.get(f.file_path) ?? undefined} className="link text-sm">
                        Download
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </>
  );
}
