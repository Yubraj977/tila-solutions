import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "student";

export type Profile = {
  id: string;
  full_name: string | null;
  role: Role;
};

/** Returns the signed-in user's profile, or redirects to /login. */
export async function requireProfile(role?: Role): Promise<Profile> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", userId)
    .single<Profile>();

  if (!profile) redirect("/login");
  if (role && profile.role !== role) redirect("/dashboard");
  return profile;
}
