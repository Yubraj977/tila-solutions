"use client";

import { useActionState, useRef, useState } from "react";
import {
  addLesson,
  createCourse,
  enrollStudent,
  recordMaterial,
  updateCourse,
  updateLesson,
  type FormState,
} from "./actions";
import type { Course, Lesson } from "@/lib/courses";
import { createClient } from "@/lib/supabase/client";

export const field =
  "w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30";

function Status({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-danger">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-ink">{state.ok}</p>;
  return null;
}

export function NewCourseForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createCourse, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-4">
      <label className="min-w-64 flex-1 space-y-1.5">
        <span className="text-sm text-muted">Course title</span>
        <input name="title" required placeholder="e.g. Grade 10 science" className={field} />
      </label>
      <button disabled={pending} className="btn btn-solid">{pending ? "Creating…" : "Create course"}</button>
      <Status state={state} />
    </form>
  );
}

export function CourseDetailsForm({ course }: { course: Course }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateCourse, {});
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="id" value={course.id} />
      <label className="space-y-1.5 sm:col-span-2">
        <span className="text-sm text-muted">Title</span>
        <input name="title" required defaultValue={course.title} className={field} />
      </label>
      <label className="space-y-1.5 sm:col-span-2">
        <span className="text-sm text-muted">What students will learn</span>
        <textarea name="summary" rows={3} defaultValue={course.summary ?? ""} className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Price in US dollars (leave empty for free)</span>
        <input
          name="price"
          inputMode="decimal"
          defaultValue={course.price_cents == null ? "" : course.price_cents / 100}
          className={field}
        />
      </label>
      <label className="flex items-center gap-3 sm:col-span-2">
        <input type="checkbox" name="published" defaultChecked={course.published} className="size-4 accent-ink" />
        <span className="text-ink">Published (students can see it)</span>
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={pending} className="btn btn-solid">{pending ? "Saving…" : "Save course"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

/** Adds a lesson, or edits one when `lesson` is given. */
export function LessonForm({ courseId, lesson }: { courseId: string; lesson?: Lesson }) {
  const [state, action, pending] = useActionState<FormState, FormData>(lesson ? updateLesson : addLesson, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={formRef}
      action={async (fd) => {
        await action(fd);
        if (!lesson) formRef.current?.reset();
      }}
      className="space-y-5"
    >
      <input type="hidden" name="course_id" value={courseId} />
      {lesson && <input type="hidden" name="id" value={lesson.id} />}
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">Lesson title</span>
        <input name="title" required defaultValue={lesson?.title} className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">Video link (YouTube or Vimeo, optional)</span>
        <input name="video_url" type="url" placeholder="https://" defaultValue={lesson?.video_url ?? ""} className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">Notes for this lesson (optional)</span>
        <textarea name="body" rows={6} defaultValue={lesson?.body ?? ""} className={field} />
        <span className="block text-xs text-muted">
          Formatting: <code># Heading</code>, <code>**bold**</code>, <code>- list item</code>, <code>[link](https://…)</code>
        </span>
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className="btn btn-solid">
          {lesson ? (pending ? "Saving…" : "Save lesson") : pending ? "Adding…" : "Add lesson"}
        </button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function UploadForm({ courseId, lessons }: { courseId: string; lessons: Lesson[] }) {
  const [state, setState] = useState<FormState>({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file") as File | null;
    if (!file || !file.size) return setState({ error: "Choose a file." });
    if (file.size > 100 * 1024 * 1024) return setState({ error: "Files can be up to 100 MB." });

    setBusy(true);
    setState({});
    const safe = file.name.replace(/[^\w.\-]+/g, "-").slice(-80);
    const path = `${courseId}/${crypto.randomUUID()}-${safe}`;
    const { error } = await createClient().storage.from("materials").upload(path, file, { contentType: file.type });
    if (error) {
      setBusy(false);
      return setState({ error: error.message });
    }
    const result = await recordMaterial({
      courseId,
      lessonId: String(fd.get("lesson_id") || "") || null,
      title: String(fd.get("title") || "").trim() || file.name,
      filePath: path,
      size: file.size,
    });
    setBusy(false);
    setState(result);
    if (!result.error) formRef.current?.reset();
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <label className="space-y-1.5 sm:col-span-2">
        <span className="text-sm text-muted">File (PDF, slides, worksheet, audio…)</span>
        <input name="file" type="file" required className={`${field} file:mr-4 file:border-0 file:bg-transparent file:text-ink`} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Name students see (optional)</span>
        <input name="title" className={field} />
      </label>
      <label className="space-y-1.5">
        <span className="text-sm text-muted">Attach to lesson</span>
        <select name="lesson_id" className={field} defaultValue="">
          <option value="">Whole course</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.position}. {l.title}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={busy} className="btn">{busy ? "Uploading…" : "Upload"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function EnrollForm({
  courseId,
  students,
}: {
  courseId: string;
  students: { id: string; full_name: string | null }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(enrollStudent, {});
  if (!students.length) return <p className="text-sm text-muted">Every student is already enrolled, or no one has signed up yet.</p>;
  return (
    <form action={action} className="flex flex-wrap items-end gap-4">
      <input type="hidden" name="course_id" value={courseId} />
      <label className="min-w-64 flex-1 space-y-1.5">
        <span className="text-sm text-muted">Student</span>
        <select name="student_id" required defaultValue="" className={field}>
          <option value="" disabled>
            Choose a student
          </option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name ?? "Unnamed student"}
            </option>
          ))}
        </select>
      </label>
      <button disabled={pending} className="btn">{pending ? "Enrolling…" : "Enroll"}</button>
      <Status state={state} />
    </form>
  );
}
