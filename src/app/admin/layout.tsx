import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/schedule", label: "Schedule" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/payments", label: "Payments" },
];

// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profile = await requireProfile("admin");
  return (
    <AppShell profile={profile} nav={nav}>
      {children}
    </AppShell>
  );
}
