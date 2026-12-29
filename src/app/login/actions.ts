"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string; unconfirmedEmail?: string; codeEmail?: string };


// Emailed links must come back to the host the form was sent from: the PKCE verifier cookie lives there.
async function linkBase() {
  const origin = (await headers()).get("origin");
  try {
    const url = new URL(origin ?? "");
    if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
  } catch {}
  return siteUrl();
}

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

function friendly(message: string) {
  const m = message.toLowerCase();
  console.error("[auth]", message);
  if (m.includes("fetch failed") || m.includes("retryable"))
    return "We couldn’t reach the sign-in service. Check the Supabase settings in .env.local and try again.";
  if (m.includes("rate limit") || m.includes("security purposes"))
    return "Too many emails were sent just now. Wait a minute and try again.";
  if (m.includes("already registered")) return "There’s already an account with that email. Sign in instead.";
  if (m.includes("password")) return message;
  return "Something went wrong. Please try again.";
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email")).trim();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(formData.get("password")),
  });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error: "Your email isn’t confirmed yet. Open the link we emailed you, or send a new one.",
        unconfirmedEmail: email,
      };
    }
    if (error.code === "invalid_credentials") return { error: "That email and password don’t match. Try again." };
    return { error: friendly(error.message) };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email")).trim();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: String(formData.get("password")),
    options: {
      data: { full_name: String(formData.get("full_name") ?? "").trim() },
      emailRedirectTo: `${await linkBase()}/auth/confirm?next=/dashboard`,
    },
  });
  if (error) return { error: friendly(error.message) };
  // An existing, confirmed email returns a user with no identities (no email is sent).
  if (data.user && !data.user.identities?.length) {
    return { error: "There’s already an account with that email. Sign in instead." };
  }
  if (!data.session) {
    return { message: `We sent a confirmation link to ${email}. Open it to finish signing up.`, unconfirmedEmail: email };
  }
  redirect("/dashboard");
}

export async function resendConfirmation(email: string): Promise<AuthState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await linkBase()}/auth/confirm?next=/dashboard` },
  });
  if (error) return { error: friendly(error.message), unconfirmedEmail: email };
  return { message: `A new confirmation link is on its way to ${email}.`, unconfirmedEmail: email };
}

export async function requestPasswordReset(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email")).trim();
  // Same answer whether or not the account exists, so emails can't be probed.
  const sent = { message: `If there’s an account for ${email}, we’ve emailed a code and a link.`, codeEmail: email };
  const admin = createAdminClient();

  if (!admin) {
    // Fallback until SUPABASE_SECRET_KEY is set: Supabase's own email, link only.
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${await linkBase()}/auth/confirm?next=/reset-password`,
    });
    if (error) return { error: friendly(error.message) };
    return { message: `If there’s an account for ${email}, a reset link is on its way.` };
  }

  // Make the code ourselves and send it through Resend. The token_hash link works in any browser.
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) {
    if (error.status === 404 || error.code === "user_not_found") return sent;
    return { error: friendly(error.message) };
  }
  const { email_otp, hashed_token } = data.properties;
  const link = `${await linkBase()}/auth/confirm?token_hash=${hashed_token}&type=recovery&next=/reset-password`;
  const ok = await sendEmail(
    email,
    `Your Tila reset code: ${email_otp}`,
    `Someone asked to reset the password for your Tila account.\n\n` +
      `Your code is ${email_otp}\n\n` +
      `Type it on the reset page, or open this link:\n${link}\n\n` +
      `The code and link expire in one hour. If this wasn’t you, ignore this email.`,
  );
  if (!ok) return { error: "We couldn’t send the email just now. Try again in a minute." };
  return sent;
}

export async function verifyResetCode(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email")).trim();
  const token = String(formData.get("code")).replace(/\s/g, "");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "recovery" });
  if (error) return { error: "That code is wrong or has expired. Check the email or request a new one.", codeEmail: email };
  redirect("/reset-password");
}

export async function updatePassword(_: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password"));
  if (password !== String(formData.get("confirm"))) return { error: "The two passwords don’t match." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Choose a password different from your old one."
          : error.message.includes("session")
            ? "Your reset link has expired. Request a new one."
            : error.message,
    };
  }
  redirect("/dashboard");
}
