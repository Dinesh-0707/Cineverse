import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

// Authenticated encryption (AES-256-GCM) for individual database values, such
// as a user's 2FA secret. Pure: it takes the environment as an argument so it
// can be tested, and imports nothing from Next.
//
// Stored form:  <version>.<iv>.<tag>.<ciphertext>   (all base64url)
//   v2  key derived from ENCRYPTION_KEY       (preferred; independent of sessions)
//   v1  key derived from SESSION_SECRET       (used when ENCRYPTION_KEY isn't set)
// Both stay readable, so adding ENCRYPTION_KEY later doesn't lock anyone out;
// new values then use v2.

type Env = Record<string, string | undefined>;

const MIN_KEY_LENGTH = 32;

function derive(secret: string | undefined, name: string, purpose: string): Buffer {
  if (!secret || secret.length < MIN_KEY_LENGTH) {
    throw new Error(`${name} must be set to at least ${MIN_KEY_LENGTH} characters.`);
  }
  return createHmac("sha256", secret).update(`cineverse:${purpose}`).digest();
}

function keyFor(version: "v1" | "v2", purpose: string, env: Env): Buffer {
  return version === "v2"
    ? derive(env.ENCRYPTION_KEY, "ENCRYPTION_KEY", purpose)
    : derive(env.SESSION_SECRET, "SESSION_SECRET", purpose);
}

export function encryptField(plain: string, purpose: string, env: Env = process.env): string {
  const version = env.ENCRYPTION_KEY ? "v2" : "v1";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(version, purpose, env), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [version, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

export function decryptField(stored: string, purpose: string, env: Env = process.env): string {
  const [version, iv, tag, data] = stored.split(".");
  if ((version !== "v1" && version !== "v2") || !iv || !tag || !data) {
    throw new Error("Unreadable encrypted value.");
  }
  const decipher = createDecipheriv("aes-256-gcm", keyFor(version, purpose, env), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

// Keyed one-way hash for short codes (password-reset codes). A plain or slow
// hash of a 6-digit code can be cracked offline in seconds by anyone who gets a
// copy of the database; HMAC with a server-side secret cannot, and it costs
// nothing to compute.
export function hashCode(value: string, purpose: string, env: Env = process.env): string {
  return createHmac("sha256", keyFor(env.ENCRYPTION_KEY ? "v2" : "v1", purpose, env)).update(value).digest("hex");
}
