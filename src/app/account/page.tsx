import type { Metadata } from "next";
import { connection } from "next/server";
import { PasswordForm, ProfileForm } from "./forms";
import { AppShell } from "@/components/app-shell";
import { ADMIN_NAV, STUDENT_NAV } from "@/components/nav";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your account" };

export const instant = false;

export default async function AccountPage() {
  await connection();
  const profile = await requireProfile();
  const supabase = await createClient();
  const [{ data: claims }, { data: extra }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("profiles").select("phone").eq("id", profile.id).single<{ phone: string | null }>(),
  ]);

  return (
    <AppShell profile={profile} nav={profile.role === "admin" ? ADMIN_NAV : STUDENT_NAV}>
      <div className="max-w-3xl space-y-16">
        <header>
          <h1 className="font-display text-4xl font-light text-ink">Your account</h1>
        </header>
        <section>
          <h2 className="font-display text-2xl font-normal text-ink">Details</h2>
          <div className="mt-6">
            <ProfileForm
              fullName={profile.full_name ?? ""}
              phone={extra?.phone ?? ""}
              email={String(claims?.claims?.email ?? "")}
            />
          </div>
        </section>
        <section>
          <h2 className="font-display text-2xl font-normal text-ink">Password</h2>
          <div className="mt-6">
            <PasswordForm />
          </div>
        </section>
      </div>
    </AppShell>
  );
}
