"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatDay, formatTime, isClassKind, KIND_LABEL, type Booking, timeZoneLabel } from "@/lib/booking";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type BookState = { error?: string };

export async function bookSlot(_: BookState, formData: FormData): Promise<BookState> {
  const kind = formData.get("kind");
  const startsAt = String(formData.get("starts_at") ?? "");
  if (!isClassKind(kind) || !startsAt) return { error: "Pick a time first." };

  const supabase = await createClient();
  const { data: booking, error } = await supabase
    .rpc("book_slot", { p_kind: kind, p_starts_at: startsAt, p_note: String(formData.get("note") ?? "") })
    .single<Booking>();

  if (error || !booking) return { error: error?.message ?? "That time could not be booked." };

  await emailBooking(booking);
  revalidatePath("/student");
  redirect("/student?booked=1");
}

export async function cancelBooking(formData: FormData) {
  const supabase = await createClient();
  await supabase.rpc("cancel_booking", { p_booking_id: String(formData.get("id")) });
  revalidatePath("/student");
  revalidatePath("/admin");
}

async function emailBooking(booking: Booking) {
  const supabase = await createClient();
  const [{ data: claims }, { data: settings }, { data: profile }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("teacher_settings").select("timezone").single<{ timezone: string }>(),
    supabase.from("profiles").select("full_name").eq("id", booking.student_id).single<{ full_name: string | null }>(),
  ]);
  const email = claims?.claims?.email as string | undefined;
  if (!email) return;

  const tz = settings?.timezone ?? "UTC";
  const when = `${formatDay(booking.starts_at, tz)}, ${formatTime(booking.starts_at, tz)}`;
  const what = booking.title ?? KIND_LABEL[booking.kind];

  await sendEmail(
    email,
    `Booked: ${what} on ${when}`,
    [
      `Hi ${profile?.full_name?.split(" ")[0] ?? "there"},`,
      "",
      `Your class with Tila is booked for ${when} (${timeZoneLabel(tz)}).`,
      booking.meeting_url ? `Join here: ${booking.meeting_url}` : "Tila will send the video link before the class.",
      "",
      `See or cancel your classes: ${siteUrl()}/student`,
    ].join("\n"),
  );
}
