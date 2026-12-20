"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { isClassKind } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

async function adminClient() {
  await requireProfile("admin");
  return createClient();
}

function done(message: string): FormState {
  revalidatePath("/admin/schedule");
  revalidatePath("/admin");
  return { ok: message };
}

export async function saveSettings(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const timezone = String(formData.get("timezone") ?? "").trim();
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    return { error: "That time zone isn’t recognised. Try something like Asia/Kathmandu." };
  }
  const meeting = String(formData.get("meeting_url") ?? "").trim();
  if (meeting && !/^https:\/\//.test(meeting)) return { error: "The meeting link should start with https://" };

  const { error } = await supabase
    .from("teacher_settings")
    .update({
      timezone,
      meeting_url: meeting || null,
      min_notice_hours: Number(formData.get("min_notice_hours")),
      booking_window_days: Number(formData.get("booking_window_days")),
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  return error ? { error: error.message } : done("Settings saved.");
}

export async function addRule(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const kind = formData.get("kind");
  if (!isClassKind(kind)) return { error: "Choose a kind of class." };
  const weekdays = formData.getAll("weekday").map(Number);
  if (!weekdays.length) return { error: "Choose at least one day." };

  const rows = weekdays.map((weekday) => ({
    weekday,
    kind,
    start_time: String(formData.get("start_time")),
    end_time: String(formData.get("end_time")),
    slot_minutes: Number(formData.get("slot_minutes")),
    capacity: kind === "group" ? Number(formData.get("capacity") || 1) : 1,
    title: String(formData.get("title") ?? "").trim() || null,
  }));
  const { error } = await supabase.from("availability_rules").insert(rows);
  if (error) {
    return {
      error: error.message.includes("check")
        ? "Check the times: the end must be after the start, and there must be room for at least one class."
        : error.message,
    };
  }
  return done("Hours added.");
}

export async function deleteRule(formData: FormData) {
  const supabase = await adminClient();
  await supabase.from("availability_rules").delete().eq("id", Number(formData.get("id")));
  revalidatePath("/admin/schedule");
}

export async function blockDay(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminClient();
  const day = String(formData.get("day") ?? "");
  if (!day) return { error: "Pick a date." };
  const { error } = await supabase
    .from("blocked_days")
    .upsert({ day, reason: String(formData.get("reason") ?? "").trim() || null });
  return error ? { error: error.message } : done("Day blocked.");
}

export async function unblockDay(formData: FormData) {
  const supabase = await adminClient();
  await supabase.from("blocked_days").delete().eq("day", String(formData.get("day")));
  revalidatePath("/admin/schedule");
}

export async function adminCancelBooking(formData: FormData) {
  const supabase = await adminClient();
  await supabase.rpc("cancel_booking", { p_booking_id: String(formData.get("id")) });
  revalidatePath("/admin/schedule");
  revalidatePath("/admin");
}
