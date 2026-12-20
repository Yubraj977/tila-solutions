import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

// Per-user, auth-gated route: allowed to block on the session.
export const instant = false;

export default async function DashboardPage() {
  const profile = await requireProfile();
  redirect(profile.role === "admin" ? "/admin" : "/student");
}
