import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

const NOTICES: Record<string, { text: string; tone: "error" | "info" }> = {
  confirm: {
    text: "That link didn’t work, or has already been used. If you’ve confirmed your email, sign in below.",
    tone: "error",
  },
  reset: { text: "That reset link has expired. Request a new one below.", tone: "error" },
  confirmed: { text: "Your email is confirmed. Sign in to continue.", tone: "info" },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error, notice, mode } = await searchParams;
  const nextPath = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  // Already signed in: go where they were headed instead of showing the form again.
  if (!error) {
    const { data } = await (await createClient()).auth.getClaims();
    if (data?.claims) redirect(nextPath ?? "/dashboard");
  }
  const banner = NOTICES[String(error ?? notice ?? "")];

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-2xl">
          Tila
        </Link>
        <h1 className="mt-8 font-display text-3xl font-light">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-muted">Sign in to see your classes and course materials.</p>
        {banner && (
          <p className={`mt-4 text-sm ${banner.tone === "error" ? "text-danger" : "text-ink"}`}>{banner.text}</p>
        )}
        <div className="mt-8">
          <LoginForm
            next={nextPath}
            initialMode={mode === "signup" ? "signup" : "signin"}
          />
        </div>
      </div>
    </main>
  );
}
