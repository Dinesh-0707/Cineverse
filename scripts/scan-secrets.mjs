// Fails (exit 1) if anything that looks like a real secret is in git: in any
// commit's history or in the current files. Run it before pushing and in CI:
//
//   npm run scan:secrets
//
// It also checks the actual values in your local .env / .env.local against
// the history when those files exist (skipped in CI, where they don't).
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const PATTERNS = {
  "Resend API key": /\bre_[A-Za-z0-9]{20,}\b/,
  "Vercel Blob token": /vercel_blob_rw_[A-Za-z0-9_]{10,}/,
  "Database URL with a password": /postgres(?:ql)?:\/\/[^\s:'"]+:(?!password\b)[^\s@'"]{6,}@/,
  "JWT / signed token": /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/,
  "Private key block": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "AWS access key": /\bAKIA[0-9A-Z]{16}\b/,
  "GitHub token": /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  "Slack token": /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  "Stripe key": /\b[sr]k_(live|test)_[A-Za-z0-9]{16,}\b/,
  "Sentry auth token": /\bsntrys?_[A-Za-z0-9]{20,}/,
  "Hard-coded secret assignment": /(SECRET|TOKEN|API_KEY|PASSWORD)\s*[:=]\s*["'][A-Za-z0-9+/_=-]{16,}["']/,
};
const PLACEHOLDER = /xxxx|your-|replace-with|process\.env|user:password@/i;
const SKIP_FILES = /(^|\/)(package-lock\.json|\.env\.example)$/;

const run = (cmd) => execSync(cmd, { maxBuffer: 1 << 30, encoding: "utf8" });
const problems = [];

// 1) Every line ever added in any commit.
const history = run("git log --all -p --no-color -- . ':(exclude)package-lock.json'");
const added = history.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
for (const [name, re] of Object.entries(PATTERNS)) {
  for (const line of added) {
    if (re.test(line) && !PLACEHOLDER.test(line)) problems.push(`history: ${name}: ${line.slice(0, 60)}…`);
  }
}

// 2) Files that must never be committed, at any point in history.
const everTracked = run("git log --all --name-only --pretty=format:").split("\n");
for (const f of new Set(everTracked)) {
  if (/(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example")) problems.push(`history: env file committed: ${f}`);
  if (/\.(pem|p12|key)$|(^|\/)id_rsa|\.sqlite$|(^|\/)dev\.db$/.test(f)) problems.push(`history: sensitive file committed: ${f}`);
}

// 3) Files currently tracked.
for (const f of run("git ls-files").split("\n").filter(Boolean)) {
  if (SKIP_FILES.test(f) || !existsSync(f)) continue;
  let text;
  try {
    text = readFileSync(f, "utf8");
  } catch {
    continue;
  }
  for (const [name, re] of Object.entries(PATTERNS)) {
    for (const line of text.split("\n")) {
      if (re.test(line) && !PLACEHOLDER.test(line)) problems.push(`${f}: ${name}`);
    }
  }
}

// 4) Your real local values must not appear anywhere in history.
for (const file of [".env", ".env.local"]) {
  if (!existsSync(file)) continue;
  for (const l of readFileSync(file, "utf8").split("\n")) {
    const m = l.match(/^([A-Z_0-9]+)=(.*)$/);
    if (!m) continue;
    const value = m[2].trim().replace(/^["']|["']$/g, "");
    const pw = value.match(/^[a-z]+:\/\/[^:]+:([^@]+)@/)?.[1];
    for (const candidate of [value, pw]) {
      if (candidate && candidate.length >= 12 && history.includes(candidate)) {
        problems.push(`history contains the real value of ${m[1]} from ${file}`);
        break;
      }
    }
  }
}

if (problems.length) {
  console.error(`Possible secrets found (${problems.length}):`);
  for (const p of [...new Set(problems)]) console.error(`  - ${p}`);
  console.error("Rotate anything real, then remove it from git history.");
  process.exit(1);
}
console.log(`No secrets found in ${run("git rev-list --all --count").trim()} commits or the current files.`);
