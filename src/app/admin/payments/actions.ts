"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

export async function reviewOrder(formData: FormData) {
  await requireProfile("admin");
  const supabase = await createClient();
  await supabase.rpc("review_order", {
    p_order_id: String(formData.get("id")),
    p_approve: formData.get("decision") === "approve",
    p_note: String(formData.get("note") ?? ""),
  });
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}

export async function savePaymentInstructions(_: FormState, formData: FormData): Promise<FormState> {
  await requireProfile("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("teacher_settings")
    .update({ payment_instructions: String(formData.get("payment_instructions") ?? "").trim() || null })
    .eq("id", true);
  if (error) return { error: error.message };
  revalidatePath("/admin/payments");
  return { ok: "Saved." };
}
