import Link from "next/link";
import { ForgotForm } from "./form";

export const instant = false;

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  const { error } = await searchParams;
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-2xl">
          Tila
        </Link>
        <h1 className="mt-8 font-display text-3xl font-light">Reset your password</h1>
        <p className="mt-2 text-muted">We’ll email you a code and a link to choose a new one.</p>
        {error === "reset" && (
          <p className="mt-4 text-sm text-danger">That reset link has expired or was already used. Request a new one.</p>
        )}
        <div className="mt-8">
          <ForgotForm />
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Remembered it?{" "}
          <Link href="/login" className="link">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
