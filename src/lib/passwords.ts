import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

// Password hashing with scrypt (memory-hard, so GPUs and custom chips gain
// little), run on Node's thread pool so a login never freezes the server.
//
// Stored form:  scrypt$<log2 N>$<r>$<p>$<salt>$<hash>      (salt and hash base64url)
// The cost lives inside each hash, so it can be raised later without breaking
// existing accounts, and a hash tells us whether it needs upgrading.
//
// Accounts created before this used bcrypt ("$2a$/$2b$..."). Those still sign
// in (verifyPassword checks both) and are replaced with a scrypt hash the next
// time the person signs in, the only moment we hold the real password.
//
// Parameters follow OWASP's scrypt guidance: N=2^16, r=8, p=2 (64 MiB).
export const SCRYPT_LOG_N = 16;
export const SCRYPT_R = 8;
export const SCRYPT_P = 2;
const KEY_BYTES = 32;
const SALT_BYTES = 16;

function derive(password: string, salt: Buffer, logN: number, r: number, p: number): Promise<Buffer> {
  const N = 2 ** logN;
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"), // same text typed on different devices hashes the same
      salt,
      KEY_BYTES,
      { N, r, p, maxmem: 256 * N * r },
      (err, key) => (err ? reject(err) : resolve(key))
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, salt, SCRYPT_LOG_N, SCRYPT_R, SCRYPT_P);
  return ["scrypt", SCRYPT_LOG_N, SCRYPT_R, SCRYPT_P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

function isBcrypt(stored: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(stored);
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (isBcrypt(stored)) return bcrypt.compare(password, stored); // legacy accounts
  const [scheme, logN, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "base64url");
    const actual = await derive(password, Buffer.from(salt, "base64url"), Number(logN), Number(r), Number(p));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// True for bcrypt hashes and for scrypt hashes made with weaker settings than
// today's.
export function needsRehash(stored: string): boolean {
  if (isBcrypt(stored)) return true;
  const [scheme, logN, r, p] = stored.split("$");
  if (scheme !== "scrypt") return true;
  return Number(logN) < SCRYPT_LOG_N || Number(r) < SCRYPT_R || Number(p) < SCRYPT_P;
}

// Used when an email has no account: do the same amount of work as a real
// check, so how long a sign-in takes doesn't reveal whether an account exists.
const DUMMY_HASH_PROMISE = hashPassword("not-a-real-password-just-a-timing-decoy");
export async function burnPasswordCheck(password: string): Promise<void> {
  await verifyPassword(password, await DUMMY_HASH_PROMISE);
}
