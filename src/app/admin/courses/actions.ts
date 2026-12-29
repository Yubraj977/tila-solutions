"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

async function adminClient() {
  await requireProfile("admin");
  return createClient();
}

function priceCents(value: FormDataEntryValue | null) {
  const n = String(value ?? "").trim();
  if (!n) return null;
  const parsed = Math.round(Number(n) * 100);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : NaN;
}

export async function createCourse(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Give the course a title." };
  const { data, error } = await supabase.from("courses").insert({ title }).select("id").single();
  if (error) return { error: error.message };
  redirect(`/admin/courses/${data.id}`);
}

export async function updateCourse(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const id = String(formData.get("id"));
  const price = priceCents(formData.get("price"));
  if (Number.isNaN(price)) return { error: "The price should be a number, or empty for a free course." };

  const { error } = await supabase
    .from("courses")
    .update({
      title: String(formData.get("title") ?? "").trim(),
      summary: String(formData.get("summary") ?? "").trim() || null,
      price_cents: price,
      currency: "USD",
      published: formData.get("published") === "on",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: error.message };
  updateTag("catalog");
  updateTag("catalog");
  revalidatePath(`/admin/courses/${id}`);
  revalidatePath("/admin/courses");
  return { ok: "Saved." };
}

export async function deleteCourse(formData: FormData) {
  const supabase = await adminClient();
  const id = String(formData.get("id"));

  // Paid orders are kept as records, so a sold course is unpublished instead of deleted.
  const { count: orders } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("course_id", id);
  if (orders) {
    await supabase.from("courses").update({ published: false }).eq("id", id);
    updateTag("catalog");
    revalidatePath("/admin/courses");
    redirect("/admin/courses?notice=unpublished");
  }

  const { data: files } = await supabase.from("materials").select("file_path").eq("course_id", id);
  if (files?.length) await supabase.storage.from("materials").remove(files.map((f) => f.file_path));
  await supabase.from("courses").delete().eq("id", id);
  updateTag("catalog");
  revalidatePath("/admin/courses");
  redirect("/admin/courses");
}

export async function addLesson(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const courseId = String(formData.get("course_id"));
  const video = String(formData.get("video_url") ?? "").trim();
  if (video && !video.startsWith("https://")) return { error: "The video link should start with https://" };

  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", courseId);
  const { error } = await supabase.from("lessons").insert({
    course_id: courseId,
    position: (count ?? 0) + 1,
    title: String(formData.get("title") ?? "").trim(),
    body: String(formData.get("body") ?? "").trim() || null,
    video_url: video || null,
  });
  if (error) return { error: error.message.includes("check") ? "Give the lesson a title." : error.message };
  updateTag("catalog");
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: "Lesson added." };
}

export async function updateLesson(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const courseId = String(formData.get("course_id"));
  const video = String(formData.get("video_url") ?? "").trim();
  if (video && !video.startsWith("https://")) return { error: "The video link should start with https://" };

  const { error } = await supabase
    .from("lessons")
    .update({
      title: String(formData.get("title") ?? "").trim(),
      body: String(formData.get("body") ?? "").trim() || null,
      video_url: video || null,
    })
    .eq("id", String(formData.get("id")))
    .eq("course_id", courseId);
  if (error) return { error: error.message.includes("check") ? "Give the lesson a title." : error.message };
  updateTag("catalog");
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: "Saved." };
}

export async function deleteLesson(formData: FormData) {
  const supabase = await adminClient();
  await supabase.from("lessons").delete().eq("id", String(formData.get("id")));
  updateTag("catalog");
  revalidatePath(`/admin/courses/${formData.get("course_id")}`);
}

export async function moveLesson(formData: FormData) {
  const supabase = await adminClient();
  const courseId = String(formData.get("course_id"));
  const id = String(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  const { data: lessons } = await supabase.from("lessons").select("id").eq("course_id", courseId).order("position");
  if (!lessons) return;
  const ids = lessons.map((l) => l.id);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((lessonId, idx) => supabase.from("lessons").update({ position: idx + 1 }).eq("id", lessonId)));
  updateTag("catalog");
  revalidatePath(`/admin/courses/${courseId}`);
}

/** Records a file the browser already uploaded to storage. */
export async function recordMaterial(input: {
  courseId: string;
  lessonId: string | null;
  title: string;
  filePath: string;
  size: number;
}): Promise<FormState> {
  const supabase = await adminClient();
  const { error } = await supabase.from("materials").insert({
    course_id: input.courseId,
    lesson_id: input.lessonId,
    title: input.title,
    file_path: input.filePath,
    size_bytes: input.size,
  });
  if (error) {
    await supabase.storage.from("materials").remove([input.filePath]);
    return { error: error.message };
  }
  revalidatePath(`/admin/courses/${input.courseId}`);
  return { ok: "Uploaded." };
}

export async function deleteMaterial(formData: FormData) {
  const supabase = await adminClient();
  const path = String(formData.get("file_path"));
  await supabase.storage.from("materials").remove([path]);
  await supabase.from("materials").delete().eq("file_path", path);
  revalidatePath(`/admin/courses/${formData.get("course_id")}`);
}

export async function enrollStudent(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const courseId = String(formData.get("course_id"));
  const studentId = String(formData.get("student_id") ?? "");
  if (!studentId) return { error: "Choose a student." };
  const { error } = await supabase.from("enrollments").upsert({ course_id: courseId, student_id: studentId });
  if (error) return { error: error.message };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: "Student enrolled." };
}

export async function unenrollStudent(formData: FormData) {
  const supabase = await adminClient();
  const courseId = String(formData.get("course_id"));
  await supabase.from("enrollments").delete().eq("course_id", courseId).eq("student_id", String(formData.get("student_id")));
  revalidatePath(`/admin/courses/${courseId}`);
}
