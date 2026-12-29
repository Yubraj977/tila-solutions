import "server-only";
import Stripe from "stripe";
import { sendEmail } from "@/lib/email";
import { formatMoney } from "@/lib/money";
import { siteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

/** Null until STRIPE_SECRET_KEY is set; the buy page then says card payments aren't on yet. */
export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

/** Enrolls the student once Stripe says the session is paid. Safe to call more than once. */
export async function fulfillCheckout(sessionId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!stripe || !admin) return false;
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const { course_id, student_id } = session.metadata ?? {};
  if (session.payment_status !== "paid" || !course_id || !student_id) return false;

  const { data: isNew, error } = await admin.rpc("complete_stripe_order", {
    p_session_id: session.id,
    p_student_id: student_id,
    p_course_id: course_id,
    p_amount_cents: session.amount_total ?? 0,
    p_currency: session.currency ?? "",
  });
  if (error) throw new Error(`Couldn't record Stripe payment ${session.id}: ${error.message}`);
  if (isNew) await sendPurchaseEmails(session, course_id);
  return true;
}

/** Receipt to the student, heads-up to Tila. Email failures are logged, never thrown. */
async function sendPurchaseEmails(session: Stripe.Checkout.Session, courseId: string) {
  const admin = createAdminClient()!;
  const [{ data: course }, { data: admins }] = await Promise.all([
    admin.from("courses").select("title").eq("id", courseId).single<{ title: string }>(),
    admin.from("profiles").select("id").eq("role", "admin"),
  ]);
  const title = course?.title ?? "your course";
  const amount = formatMoney(session.amount_total ?? 0, (session.currency ?? "usd").toUpperCase());
  const studentEmail = session.customer_details?.email ?? session.customer_email;
  const name = session.customer_details?.name;

  if (studentEmail && !studentEmail.endsWith("@tila.test")) {
    await sendEmail(
      studentEmail,
      `Your receipt: ${title}`,
      `Thanks for buying ${title}. It’s open in your account now:\n${siteUrl()}/student/courses/${courseId}\n\n` +
        `Paid: ${amount} by card\nDate: ${new Date().toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/New_York" })}\n\n` +
        `Changed your mind? Email us within 14 days for a refund: ${siteUrl()}/refunds`,
    );
  }

  const adminEmails = (
    await Promise.all((admins ?? []).map(async (a) => (await admin.auth.admin.getUserById(a.id)).data.user?.email))
  ).filter((e): e is string => !!e && !e.endsWith("@tila.test"));
  if (adminEmails.length) {
    await sendEmail(
      adminEmails,
      `New sale: ${title} (${amount})`,
      `${name ?? studentEmail ?? "A student"} just bought ${title} for ${amount}.\n\nSee all payments: ${siteUrl()}/admin/payments`,
    );
  }
}
