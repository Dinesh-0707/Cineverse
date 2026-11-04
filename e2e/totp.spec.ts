import { test, expect } from "@playwright/test";
import { base32Decode, base32Encode, codeForStep, generateSecret, otpauthUri, stepAt, verifyTotp } from "../src/lib/totp";

// RFC 6238 appendix B test vectors (SHA-1, secret "12345678901234567890"),
// shown there as 8 digits; the 6-digit code is the last six.
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));
const VECTORS: [number, string][] = [
  [59, "287082"],
  [1111111109, "081804"],
  [1111111111, "050471"],
  [1234567890, "005924"],
  [2000000000, "279037"],
  [20000000000, "353130"],
];

test.describe("TOTP", () => {
  for (const [seconds, expected] of VECTORS) {
    test(`matches the RFC 6238 vector at t=${seconds}`, () => {
      expect(codeForStep(RFC_SECRET, stepAt(seconds * 1000))).toBe(expected);
    });
  }

  test("base32 round-trips and rejects junk", () => {
    const secret = generateSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Encode(base32Decode(secret))).toBe(secret);
    expect(() => base32Decode("not*base32")).toThrow();
  });

  test("accepts the current code and one step either side, nothing further", () => {
    const now = 1_700_000_000_000;
    const step = stepAt(now);
    expect(verifyTotp(RFC_SECRET, codeForStep(RFC_SECRET, step), { now })).toBe(step);
    expect(verifyTotp(RFC_SECRET, codeForStep(RFC_SECRET, step - 1), { now })).toBe(step - 1);
    expect(verifyTotp(RFC_SECRET, codeForStep(RFC_SECRET, step + 1), { now })).toBe(step + 1);
    expect(verifyTotp(RFC_SECRET, codeForStep(RFC_SECRET, step - 2), { now })).toBeNull();
    expect(verifyTotp(RFC_SECRET, codeForStep(RFC_SECRET, step + 2), { now })).toBeNull();
  });

  test("a code cannot be used twice", () => {
    const now = 1_700_000_000_000;
    const step = stepAt(now);
    const code = codeForStep(RFC_SECRET, step);
    expect(verifyTotp(RFC_SECRET, code, { now, lastStep: null })).toBe(step);
    expect(verifyTotp(RFC_SECRET, code, { now, lastStep: step })).toBeNull();
  });

  test("rejects malformed input and spaces are ignored", () => {
    const now = 1_700_000_000_000;
    const code = codeForStep(RFC_SECRET, stepAt(now));
    for (const bad of ["", "12345", "1234567", "abcdef", "12 34"]) {
      expect(verifyTotp(RFC_SECRET, bad, { now })).toBeNull();
    }
    expect(verifyTotp(RFC_SECRET, `${code.slice(0, 3)} ${code.slice(3)}`, { now })).not.toBeNull();
  });

  test("builds an otpauth link authenticator apps understand", () => {
    const uri = otpauthUri("ABCDEFGHIJKLMNOP", "a@b.co");
    expect(uri).toBe(
      "otpauth://totp/Cineverse%3Aa%40b.co?secret=ABCDEFGHIJKLMNOP&issuer=Cineverse&algorithm=SHA1&digits=6&period=30"
    );
  });
});
