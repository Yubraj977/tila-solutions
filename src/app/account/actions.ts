"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

export async function saveProfile(_: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) return { error: "Enter your name." };
  const phone = String(formData.get("phone") ?? "").trim();
  if (phone && !/^[+\d][\d\s-]{5,19}$/.test(phone)) return { error: "That phone number doesn’t look right." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: fullName, phone: phone || null }).eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  await requireProfile();
  const password = String(formData.get("password"));
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== String(formData.get("confirm"))) return { error: "The two passwords don’t match." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "That’s your current password." : error.message };
  return { ok: "Password changed." };
}
