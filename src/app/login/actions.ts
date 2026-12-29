"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string; unconfirmedEmail?: string };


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
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await linkBase()}/auth/confirm?next=/reset-password`,
  });
  if (error) return { error: friendly(error.message) };
  // Same answer whether or not the account exists, so emails can't be probed.
  return { message: `If there’s an account for ${email}, a reset link is on its way.` };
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
