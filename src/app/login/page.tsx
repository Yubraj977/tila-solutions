import Link from "next/link";
import { LoginForm } from "./login-form";

// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-2xl">
          Tila
        </Link>
        <h1 className="mt-8 font-display text-3xl">Welcome back</h1>
        <p className="mt-2 text-ink-muted">Sign in to see your classes and course materials.</p>
        {error === "confirm" && (
          <p className="mt-4 text-sm text-danger">
            That confirmation link has expired. Sign in or request a new one.
          </p>
        )}
        <div className="mt-8">
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </div>
      </div>
    </main>
  );
}
