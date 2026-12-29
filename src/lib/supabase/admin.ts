import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service-role client for auth admin calls. Null until SUPABASE_SECRET_KEY is set. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
