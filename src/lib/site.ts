import { headers } from "next/headers";

const FALLBACK = "http://localhost:3000";

/** The public site address. An unset or malformed NEXT_PUBLIC_SITE_URL (for example just "http") must never crash a build. */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return FALLBACK;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return FALLBACK;
    return url.origin;
  } catch {
    return FALLBACK;
  }
}

/** The address the current request came from, so emailed links and payment returns land on the same host (and its cookies). */
export async function requestBase(): Promise<string> {
  const origin = (await headers()).get("origin");
  try {
    const url = new URL(origin ?? "");
    if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
  } catch {}
  return siteUrl();
}

/** Redirect to a path on whatever host the visitor is using. Route handlers' request.nextUrl can name the dev server's own host instead. */
export function redirectToPath(path: string) {
  return new Response(null, { status: 303, headers: { Location: path } });
}

/** Where students write to Tila. Shown in the footer and the policies. */
export const CONTACT_EMAIL = "hello@tila.solutions";
