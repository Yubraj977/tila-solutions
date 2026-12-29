import "server-only";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/** Null until STRIPE_SECRET_KEY is set; the buy page then offers manual payment only. */
export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

/** Enrolls the student once Stripe says the session is paid. Safe to call more than once. */
export async function fulfillCheckout(sessionId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!stripe || !admin) return false;
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const { course_id, student_id } = session.metadata ?? {};
  if (session.payment_status !== "paid" || !course_id || !student_id) return false;

  const { error } = await admin.rpc("complete_stripe_order", {
    p_session_id: session.id,
    p_student_id: student_id,
    p_course_id: course_id,
    p_amount_cents: session.amount_total ?? 0,
    p_currency: session.currency ?? "",
  });
  if (error) throw new Error(`Couldn't record Stripe payment ${session.id}: ${error.message}`);
  return true;
}
