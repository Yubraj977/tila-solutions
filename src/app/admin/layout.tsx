import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { ADMIN_NAV } from "@/components/nav";
import { requireProfile } from "@/lib/auth";


// Per-user, auth-gated route: allowed to block on the session.
export const metadata: Metadata = { title: { default: "Teacher dashboard", template: "%s · Tila Solutions" } };

export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profile = await requireProfile("admin");
  return (
    <AppShell profile={profile} nav={ADMIN_NAV}>
      {children}
    </AppShell>
  );
}
