"use client";

import { useActionState, useState } from "react";
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  regenerateBackupCodes,
} from "@/app/actions/two-factor";

const inputClass =
  "w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-base outline-none focus:border-[var(--admin-accent)] sm:text-sm";
const primary =
  "rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60";
const secondary =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)] disabled:opacity-60";

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="mt-4 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-bg)] p-4">
      <p className="text-sm font-medium">Your backup codes</p>
      <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
        Each works once if you lose your phone. Save them somewhere safe: this is the only time
        they are shown.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm" data-testid="backup-codes">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}

function Err({ text }: { text?: string }) {
  return text ? (
    <p role="alert" className="mt-1 text-xs text-[var(--admin-text-secondary)]">
      {text}
    </p>
  ) : null;
}

export default function TwoFactorPanel({ enabled, required }: { enabled: boolean; required: boolean }) {
  const [setup, begin, beginPending] = useActionState(beginTwoFactorSetup, undefined);
  const [confirm, confirmAction, confirmPending] = useActionState(confirmTwoFactorSetup, undefined);
  const [off, offAction, offPending] = useActionState(disableTwoFactor, undefined);
  const [regen, regenAction, regenPending] = useActionState(regenerateBackupCodes, undefined);
  const [panel, setPanel] = useState<"none" | "disable" | "regen">("none");

  const finished = confirm?.step === "done";
  const scanning = setup?.step === "scan" && !finished;

  if (finished) {
    return (
      <div>
        <p className="text-sm">Two-factor sign-in is now on.</p>
        <BackupCodes codes={confirm!.backupCodes ?? []} />
        <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">
          Other devices were signed out. You stay signed in here.
        </p>
      </div>
    );
  }

  if (scanning) {
    return (
      <div className="max-w-md">
        <p className="text-sm">
          1. Scan this code with an authenticator app (Google Authenticator, 1Password, Authy).
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a one-off data: QR image */}
        <img src={setup!.qr} alt="QR code for your authenticator app" width={220} height={220} className="mt-3 rounded bg-white" />
        <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">
          Can&apos;t scan? Enter this key instead:{" "}
          <code className="break-all font-mono text-[var(--admin-text)]">{setup!.secret}</code>
        </p>
        <form action={confirmAction} className="mt-4">
          <p className="text-sm">2. Enter the 6-digit code it shows.</p>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            aria-label="6-digit code"
            placeholder="123456"
            className={`mt-2 ${inputClass}`}
          />
          <Err text={confirm?.errors?.code?.[0] ?? confirm?.message} />
          <button type="submit" disabled={confirmPending} className={`mt-3 ${primary}`}>
            {confirmPending ? "Checking…" : "Turn on"}
          </button>
        </form>
      </div>
    );
  }

  if (!enabled) {
    return (
      <form action={begin} className="max-w-md">
        <p className="text-sm text-[var(--admin-text-secondary)]">
          Two-factor sign-in is <strong className="text-[var(--admin-text)]">off</strong>. With it on,
          signing in needs your password and a code from your phone, so a stolen password alone isn&apos;t
          enough to get into the backoffice.
        </p>
        {off?.message && (
          <p role="status" className="mt-3 text-sm">
            {off.message}
          </p>
        )}
        <Err text={setup?.message} />
        <button type="submit" disabled={beginPending} className={`mt-4 ${primary}`}>
          {beginPending ? "Preparing…" : "Set up two-factor sign-in"}
        </button>
      </form>
    );
  }

  return (
    <div className="max-w-md">
      <p className="text-sm">
        Two-factor sign-in is <strong>on</strong>.
      </p>

      {regen?.backupCodes && <BackupCodes codes={regen.backupCodes} />}
      {off?.message && <p className="mt-2 text-sm">{off.message}</p>}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setPanel(panel === "regen" ? "none" : "regen")} className={secondary}>
          New backup codes
        </button>
        {!required && (
          <button type="button" onClick={() => setPanel(panel === "disable" ? "none" : "disable")} className={secondary}>
            Turn off
          </button>
        )}
      </div>
      {required && (
        <p className="mt-3 text-xs text-[var(--admin-text-secondary)]">
          Two-factor sign-in is required for administrators, so it can&apos;t be turned off.
        </p>
      )}

      {panel === "regen" && (
        <form action={regenAction} className="mt-4">
          <p className="text-sm">Enter a current code (or an unused backup code) to replace your backup codes.</p>
          <input name="code" autoComplete="one-time-code" maxLength={12} aria-label="Current code" className={`mt-2 ${inputClass}`} />
          <Err text={regen?.errors?.code?.[0] ?? regen?.message} />
          <button type="submit" disabled={regenPending} className={`mt-3 ${primary}`}>
            {regenPending ? "Checking…" : "Generate new codes"}
          </button>
        </form>
      )}

      {panel === "disable" && !required && (
        <form action={offAction} className="mt-4">
          <p className="text-sm">Enter your password and a current code (or an unused backup code) to turn it off.</p>
          <input name="password" type="password" autoComplete="current-password" maxLength={72} aria-label="Your password" placeholder="Password" className={`mt-2 ${inputClass}`} />
          <Err text={off?.errors?.password?.[0]} />
          <input name="code" autoComplete="one-time-code" maxLength={12} aria-label="Current code" placeholder="123456 or a backup code" className={`mt-2 ${inputClass}`} />
          <Err text={off?.errors?.code?.[0] ?? (off?.message && !off.message.includes("now off") ? off.message : undefined)} />
          <button type="submit" disabled={offPending} className={`mt-3 ${secondary}`}>
            {offPending ? "Turning off…" : "Turn off two-factor sign-in"}
          </button>
        </form>
      )}
    </div>
  );
}
