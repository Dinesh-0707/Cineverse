// Facts the legal pages state about the business. Change them here, not in
// the page text.

// Shown on the Privacy Policy and Terms. Set NEXT_PUBLIC_SUPPORT_EMAIL in
// Vercel to a monitored mailbox before launch; the pages tell people to use
// it for privacy requests.
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "";

// Bump this whenever either policy changes in substance — it is the date
// shown to the public, so it must not be computed at request time.
export const POLICIES_UPDATED = "2 November 2026";
