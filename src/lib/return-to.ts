// Where to send someone after they choose a plan: back to the title they
// tried to watch. The value travels through the URL and a form field, so only
// accept a path inside this app's watch/theatre pages — never another site
// ("//evil.com", "/\evil.com") or anything else.
const ALLOWED_PREFIXES = ["/watch/", "/theatre/"];

export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  if (!ALLOWED_PREFIXES.some((p) => value.startsWith(p))) return null;
  if (value.includes("\\") || value.includes("//")) return null;
  return value;
}
