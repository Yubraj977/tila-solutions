"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PayState = { error?: string };

export async function submitPayment(_: PayState, formData: FormData): Promise<PayState> {
  const courseId = String(formData.get("course_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_course_payment", {
    p_course_id: courseId,
    p_reference: String(formData.get("reference") ?? ""),
  });
  if (error) return { error: error.message };
  revalidatePath("/student/payments");
  revalidatePath("/student/courses");
  redirect("/student/payments?submitted=1");
}

export async function withdrawPayment(formData: FormData) {
  const supabase = await createClient();
  await supabase.rpc("cancel_order", { p_order_id: String(formData.get("id")) });
  revalidatePath("/student/payments");
  revalidatePath("/student/courses");
}
