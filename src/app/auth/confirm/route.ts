import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles every emailed auth link: sign-up confirmation, password reset, email change.
// Works with both the default template (?code=, PKCE) and token-hash templates (?token_hash=&type=).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";
  const isReset = type === "recovery" || next === "/reset-password";
  const supabase = await createClient();

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : token_hash && type
      ? await supabase.auth.verifyOtp({ token_hash, type })
      : { error: new Error("Missing token") };

  const url = request.nextUrl.clone();
  url.search = "";
  if (error) {
    url.pathname = isReset ? "/forgot-password" : "/login";
    url.searchParams.set("error", isReset ? "reset" : "confirm");
  } else {
    url.pathname = next;
  }
  return NextResponse.redirect(url);
}
