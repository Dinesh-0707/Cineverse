// Cloudflare Turnstile: a free, privacy-friendly CAPTCHA. It only switches on
// when both keys are set, so the app works the same without them.
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY  (public, shown in the page)
//   TURNSTILE_SECRET_KEY            (private, used to check the answer)

type Env = Record<string, string | undefined>;

export function isTurnstileConfigured(env: Env = process.env): boolean {
  return !!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !!env.TURNSTILE_SECRET_KEY;
}

export const TURNSTILE_RESPONSE_FIELD = "cf-turnstile-response";
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileResult = "passed" | "failed" | "unavailable";

// "failed": Cloudflare says the answer is wrong, missing or reused: refuse.
// "unavailable": we couldn't reach Cloudflare. We let people through rather than
// locking everyone out of signing up during somebody else's outage.
export async function verifyTurnstile(
  token: unknown,
  ip: string | null,
  options: { env?: Env; fetchImpl?: typeof fetch } = {}
): Promise<TurnstileResult> {
  const env = options.env ?? process.env;
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) return "failed";

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY ?? "", response: token });
  if (ip && ip !== "unknown") body.set("remoteip", ip);

  try {
    const res = await (options.fetchImpl ?? fetch)(VERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return "unavailable";
    const data = (await res.json()) as { success?: boolean };
    return data.success === true ? "passed" : "failed";
  } catch {
    return "unavailable";
  }
}
