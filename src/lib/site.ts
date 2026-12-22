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
