/** Only same-site, absolute paths may be used as a post-login destination. Anything else falls back. */
const DEFAULT_HOME = "/cohorts";

export function safeNext(value: string | null | undefined, fallback = DEFAULT_HOME): string {
  if (!value || value.length > 300) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  if (/[\u0000-\u001f\s]/.test(value)) return fallback;
  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/auth/")) return fallback;
  return value;
}

/** Paths that need a signed-in instructor (in live mode). */
const PROTECTED_PREFIXES = ["/cohorts", "/settings", "/help"];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
