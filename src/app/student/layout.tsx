import { AppShell } from "@/components/app-shell";
import { STUDENT_NAV } from "@/components/nav";
import { requireProfile } from "@/lib/auth";


// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

export default async function StudentLayout({ children }: LayoutProps<"/student">) {
  const profile = await requireProfile("student");
  return (
    <AppShell profile={profile} nav={STUDENT_NAV}>
      {children}
    </AppShell>
  );
}
