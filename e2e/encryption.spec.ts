import { test, expect } from "@playwright/test";
import { decryptField, encryptField, hashCode } from "../src/lib/field-crypto";
import { hashPassword, needsRehash, verifyPassword } from "../src/lib/passwords";
import { withVerifiedTls } from "../src/lib/database-url";
import { createTestUser, deleteUserByEmail, getPasswordHash } from "./db";

const SESSION = "s".repeat(40);
const KEY = "k".repeat(40);

test.describe("field encryption", () => {
  test("round-trips, and the stored form never contains the plain text", () => {
    const env = { SESSION_SECRET: SESSION };
    const stored = encryptField("JBSWY3DPEHPK3PXP", "test-secret", env);
    expect(stored).not.toContain("JBSWY3DPEHPK3PXP");
    expect(stored.startsWith("v1.")).toBe(true);
    expect(decryptField(stored, "test-secret", env)).toBe("JBSWY3DPEHPK3PXP");
  });

  test("the same value encrypts differently every time (random IV)", () => {
    const env = { SESSION_SECRET: SESSION };
    expect(encryptField("x", "p", env)).not.toBe(encryptField("x", "p", env));
  });

  test("ENCRYPTION_KEY is preferred, and old v1 values stay readable after it is added", () => {
    const old = encryptField("secret", "test-secret", { SESSION_SECRET: SESSION });
    const both = { SESSION_SECRET: SESSION, ENCRYPTION_KEY: KEY };
    expect(old.startsWith("v1.")).toBe(true);
    expect(decryptField(old, "test-secret", both)).toBe("secret");
    const fresh = encryptField("secret", "test-secret", both);
    expect(fresh.startsWith("v2.")).toBe(true);
    expect(decryptField(fresh, "test-secret", both)).toBe("secret");
  });

  test("tampering, the wrong key and the wrong purpose are all refused", () => {
    const env = { SESSION_SECRET: SESSION };
    const stored = encryptField("secret", "test-secret", env);
    const [v, iv, tag, data] = stored.split(".");
    const flipped = `${v}.${iv}.${tag}.${data.slice(0, -2)}${data.endsWith("AA") ? "BB" : "AA"}`;
    expect(() => decryptField(flipped, "test-secret", env)).toThrow();
    expect(() => decryptField(stored, "test-secret", { SESSION_SECRET: "z".repeat(40) })).toThrow();
    expect(() => decryptField(stored, "other-purpose", env)).toThrow();
    expect(() => decryptField("garbage", "test-secret", env)).toThrow();
  });

  test("refuses to run with a missing or short key", () => {
    expect(() => encryptField("x", "p", {})).toThrow(/SESSION_SECRET/);
    expect(() => encryptField("x", "p", { SESSION_SECRET: "short" })).toThrow(/at least 32/);
  });
});

test.describe("password hashing", () => {
  test("hashes are salted scrypt, verify correctly, and reject the wrong password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$16$8$2$")).toBe(true);
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("correct horse battery stapl", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
    // Salted: hashing the same password twice gives different results.
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  test("no length limit: passwords that differ only after 72 bytes are different", async () => {
    // bcrypt silently ignored everything past 72 bytes, so these used to match.
    const a = "x".repeat(72) + "AAA";
    const b = "x".repeat(72) + "ZZZ";
    const hash = await hashPassword(a);
    expect(await verifyPassword(a, hash)).toBe(true);
    expect(await verifyPassword(b, hash)).toBe(false);
  });

  test("accented and emoji passwords work, and the same text typed two ways matches", async () => {
    const composed = "caf\u00e9-🔑-pass"; // é as one character
    const decomposed = "cafe\u0301-🔑-pass"; // e + combining accent
    const hash = await hashPassword(composed);
    expect(await verifyPassword(composed, hash)).toBe(true);
    expect(await verifyPassword(decomposed, hash)).toBe(true);
  });

  test("old bcrypt accounts still verify and are flagged for upgrade; current hashes are not", async () => {
    const bcrypt = (await import("bcryptjs")).default;
    const legacy = await bcrypt.hash("oldPassword123", 10);
    expect(await verifyPassword("oldPassword123", legacy)).toBe(true);
    expect(await verifyPassword("nope", legacy)).toBe(false);
    expect(needsRehash(legacy)).toBe(true);
    expect(needsRehash(await hashPassword("whatever123"))).toBe(false);
    expect(needsRehash("scrypt$12$8$1$c2FsdA$aGFzaA")).toBe(true); // weaker settings
    expect(needsRehash("not-a-hash")).toBe(true);
  });

  test("garbage in the database never verifies or crashes", async () => {
    for (const bad of ["", "scrypt$", "scrypt$16$8$2$$", "scrypt$99$8$2$YQ$YQ", "$2b$12$short", "plaintext"]) {
      expect(await verifyPassword("anything", bad), bad).toBe(false);
    }
  });

  test("an account with an old bcrypt hash is upgraded to scrypt the next time it signs in", async ({ browser }) => {
    const email = `e2e-rehash-${Date.now()}@example.com`;
    const password = "originalPass123";
    await createTestUser({ email, password, role: "USER" }); // created with a legacy bcrypt hash
    expect((await getPasswordHash(email)).startsWith("$2")).toBe(true);

    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await ctx.newPage();
    try {
      await page.goto("/login");
      await page.getByPlaceholder("Email").fill(email);
      await page.getByPlaceholder("Password").fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await page.waitForURL((u) => u.pathname !== "/login");
      expect((await getPasswordHash(email)).startsWith("scrypt$")).toBe(true);

      // And the upgraded hash still works.
      await page.context().clearCookies();
      await page.goto("/login");
      await page.getByPlaceholder("Email").fill(email);
      await page.getByPlaceholder("Password").fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await page.waitForURL((u) => u.pathname !== "/login");
    } finally {
      await ctx.close();
      await deleteUserByEmail(email);
    }
  });
});

test.describe("reset-code hashing", () => {
  test("a keyed hash: depends on the server secret, so a copy of the database can't be cracked offline", () => {
    const a = { SESSION_SECRET: "a".repeat(40) };
    const b = { SESSION_SECRET: "b".repeat(40) };
    expect(hashCode("123456", "reset-code", a)).toBe(hashCode("123456", "reset-code", a));
    expect(hashCode("123456", "reset-code", a)).not.toBe(hashCode("123456", "reset-code", b));
    expect(hashCode("123456", "reset-code", a)).not.toBe(hashCode("123457", "reset-code", a));
    expect(hashCode("123456", "reset-code", a)).not.toBe(hashCode("123456", "other-purpose", a));
  });
});

test.describe("database connection", () => {
  test("sslmode=require is upgraded to verify-full; local and explicit settings are left alone", () => {
    expect(withVerifiedTls("postgresql://u:p@h.neon.tech/db?sslmode=require")).toContain("sslmode=verify-full");
    expect(withVerifiedTls("postgresql://u:p@h/db?sslmode=verify-ca")).toContain("sslmode=verify-full");
    expect(withVerifiedTls("postgresql://u:p@h/db?sslmode=verify-full")).toBe("postgresql://u:p@h/db?sslmode=verify-full");
    expect(withVerifiedTls("postgresql://u:p@localhost:5432/db")).toBe("postgresql://u:p@localhost:5432/db");
    expect(withVerifiedTls("postgresql://u:p@h/db?sslmode=disable")).toBe("postgresql://u:p@h/db?sslmode=disable");
    expect(withVerifiedTls("not a url")).toBe("not a url");
  });
});
