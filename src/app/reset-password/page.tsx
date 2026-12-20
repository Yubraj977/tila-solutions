import Link from "next/link";
import { redirect } from "next/navigation";
import { ResetForm } from "./form";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  // Only reachable through the emailed reset link, which signs the user in.
  if (!data?.claims) redirect("/forgot-password?error=reset");

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-2xl">
          Tila
        </Link>
        <h1 className="mt-8 font-display text-3xl font-light">Choose a new password</h1>
        <p className="mt-2 text-muted">At least 8 characters.</p>
        <div className="mt-8">
          <ResetForm />
        </div>
      </div>
    </main>
  );
}
