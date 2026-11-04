"use client";

import { useActionState, useState } from "react";
import { deleteAccount } from "@/app/actions/account";

export default function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(deleteAccount, undefined);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 rounded-md border border-red-500/40 px-4 py-2 text-sm text-red-400 hover:border-red-400 hover:bg-red-500/10"
      >
        Delete account
      </button>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm("Permanently delete your account and everything in it? This can't be undone.")) {
          e.preventDefault();
        }
      }}
      className="max-w-md"
    >
      <p className="text-sm text-foreground/90">This will permanently delete:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
        <li>your account, subscription and sign-in on every device</li>
        <li>all profiles, My Lists, watch history, ratings and reviews</li>
        <li>your Theatre tickets and your referral code</li>
      </ul>
      <p className="mt-3 text-sm text-muted">There is no way to get it back. Enter your password to confirm.</p>

      <input
        name="password"
        type="password"
        autoComplete="current-password"
        maxLength={72}
        placeholder="Your password"
        aria-label="Your password"
        className="mt-3 w-full rounded-md border border-border bg-background px-4 py-3 text-base outline-none focus:border-red-400 sm:text-sm"
      />
      {state?.errors?.password && (
        <p role="alert" className="mt-1 text-xs text-red-400">
          {state.errors.password[0]}
        </p>
      )}
      {state?.message && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {state.message}
        </p>
      )}

      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="min-h-11 rounded-md bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Deleting…" : "Permanently delete my account"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-11 rounded-md border border-border px-4 text-sm text-muted hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
