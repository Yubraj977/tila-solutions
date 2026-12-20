import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

const nav = [
  { href: "/student", label: "Home" },
  { href: "/student/book", label: "Book a class" },
  { href: "/student/courses", label: "My courses" },
  { href: "/student/payments", label: "Payments" },
];

// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

export default async function StudentLayout({ children }: LayoutProps<"/student">) {
  const profile = await requireProfile("student");
  return (
    <AppShell profile={profile} nav={nav}>
      {children}
    </AppShell>
  );
}
