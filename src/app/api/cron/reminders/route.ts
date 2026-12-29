import type { NextRequest } from "next/server";
import { formatDay, formatTime, KIND_LABEL, timeZoneLabel, type Booking } from "@/lib/booking";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

// Vercel Cron calls this once a day (see vercel.json) with "Authorization: Bearer $CRON_SECRET".
// Every confirmed class starting in the next 24 hours gets one reminder.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return new Response("SUPABASE_SECRET_KEY is not set", { status: 500 });

  const now = new Date();
  const [{ data: bookings, error }, { data: settings }] = await Promise.all([
    admin
      .from("bookings")
      .select("*, profiles(full_name)")
      .eq("status", "confirmed")
      .is("reminded_at", null)
      .gte("starts_at", now.toISOString())
      .lt("starts_at", new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString())
      .returns<(Booking & { profiles: { full_name: string | null } | null })[]>(),
    admin.from("teacher_settings").select("timezone, meeting_url").single<{ timezone: string; meeting_url: string | null }>(),
  ]);
  if (error) return new Response(error.message, { status: 500 });

  const tz = settings?.timezone ?? "America/New_York";
  let sent = 0;
  for (const b of bookings ?? []) {
    const email = (await admin.auth.admin.getUserById(b.student_id)).data.user?.email;
    const link = b.meeting_url ?? settings?.meeting_url;
    if (email && !email.endsWith("@tila.test")) {
      const when = `${formatDay(b.starts_at, tz)}, ${formatTime(b.starts_at, tz)}`;
      const ok = await sendEmail(
        email,
        `Reminder: ${b.title ?? KIND_LABEL[b.kind]} on ${when}`,
        [
          `Hi ${b.profiles?.full_name?.split(" ")[0] ?? "there"},`,
          "",
          `Your class with Tila is coming up on ${when} (${timeZoneLabel(tz)}).`,
          link ? `Join here: ${link}` : "Tila will send the video link before the class.",
          "",
          `Can’t make it? Cancel from your account so the time can go to someone else: ${siteUrl()}/student`,
        ].join("\n"),
      );
      if (!ok) continue; // try again tomorrow if the class is still ahead
      sent++;
    }
    await admin.from("bookings").update({ reminded_at: new Date().toISOString() }).eq("id", b.id);
  }
  return Response.json({ checked: bookings?.length ?? 0, sent });
}
