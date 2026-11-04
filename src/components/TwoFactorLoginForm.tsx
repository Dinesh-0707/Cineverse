"use client";

import { useActionState, useState } from "react";
import { verifyLoginTwoFactor } from "@/app/actions/auth";

export default function TwoFactorLoginForm() {
  const [state, action, pending] = useActionState(verifyLoginTwoFactor, undefined);
  const [useBackup, setUseBackup] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <input
          key={useBackup ? "backup" : "code"}
          name="code"
          autoFocus
          autoComplete="one-time-code"
          inputMode={useBackup ? "text" : "numeric"}
          maxLength={useBackup ? 12 : 7}
          placeholder={useBackup ? "Backup code" : "6-digit code"}
          aria-label={useBackup ? "Backup code" : "6-digit code"}
          className="w-full rounded-md border border-border bg-background px-4 py-3 text-center text-lg tracking-[0.3em] outline-none focus:border-accent"
        />
        {state?.message && (
          <p role="alert" className="mt-2 text-xs text-accent">
            {state.message}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg min-h-11 rounded-md py-3 text-sm font-semibold text-black transition disabled:opacity-60"
      >
        {pending ? "Checking…" : "Verify"}
      </button>
      <button
        type="button"
        onClick={() => setUseBackup((v) => !v)}
        className="min-h-11 text-sm text-muted hover:text-foreground"
      >
        {useBackup ? "Use my authenticator app instead" : "Use a backup code instead"}
      </button>
    </form>
  );
}
