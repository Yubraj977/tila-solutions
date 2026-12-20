"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function enrollFree(formData: FormData) {
  const id = String(formData.get("course_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("enroll_free", { p_course_id: id });
  if (error) redirect(`/student/courses?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/student/courses");
  redirect(`/student/courses/${id}`);
}
