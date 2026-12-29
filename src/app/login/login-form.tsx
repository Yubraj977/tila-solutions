"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { resendConfirmation, signIn, signUp, type AuthState } from "./actions";

export const field =
  "w-full rounded-sm border border-line bg-surface px-3 py-2.5 text-ink outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-focus/30";

export function LoginForm({ next, initialMode = "signin" }: { next?: string; initialMode?: "signin" | "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [signInState, signInAction, signingIn] = useActionState<AuthState, FormData>(signIn, {});
  const [signUpState, signUpAction, signingUp] = useActionState<AuthState, FormData>(signUp, {});
  const [resent, setResent] = useState<AuthState | null>(null);
  const [resending, startResend] = useTransition();

  const state = resent ?? (mode === "signin" ? signInState : signUpState);
  const pending = mode === "signin" ? signingIn : signingUp;
  const email = state.unconfirmedEmail;

  return (
    <form
      action={(fd) => {
        setResent(null);
        return (mode === "signin" ? signInAction : signUpAction)(fd);
      }}
      className="space-y-4"
    >
      <input type="hidden" name="next" value={next ?? ""} />
      {mode === "signup" && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Full name</span>
          <input name="full_name" required autoComplete="name" className={field} />
        </label>
      )}
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="flex items-baseline justify-between text-sm font-medium">
          Password
          {mode === "signin" && (
            <Link href="/forgot-password" className="link text-sm font-normal">
              Forgot password?
            </Link>
          )}
        </span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className={field}
        />
      </label>

      <div aria-live="polite" className="space-y-2">
        {state.error && <p className="text-sm text-danger">{state.error}</p>}
        {state.message && <p className="text-sm text-ink">{state.message}</p>}
        {email && (
          <button
            type="button"
            disabled={resending}
            onClick={() => startResend(async () => setResent(await resendConfirmation(email)))}
            className="link text-sm disabled:opacity-60"
          >
            {resending ? "Sending…" : "Send the confirmation link again"}
          </button>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn btn-solid w-full">
        {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
      </button>

      {mode === "signup" && (
        <p className="text-center text-xs text-muted">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="link">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="link">
            privacy policy
          </Link>
          .
        </p>
      )}

      <p className="text-center text-sm text-muted">
        {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => {
            setResent(null);
            setMode(mode === "signin" ? "signup" : "signin");
          }}
          className="link"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </form>
  );
}
