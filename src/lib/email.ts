import "server-only";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const from = process.env.EMAIL_FROM ?? "Tila <onboarding@resend.dev>";

/** Sends a plain email and reports whether it went. Failures are logged, never thrown: a booking must not fail on email. */
export async function sendEmail(to: string | string[], subject: string, text: string) {
  if (!resend) return false;
  const { error } = await resend.emails.send({ from, to, subject, text });
  if (error) console.error("[email]", subject, error.message);
  return !error;
}
