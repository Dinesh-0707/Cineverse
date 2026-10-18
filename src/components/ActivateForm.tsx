"use client";

import Link from "next/link";
import { useActionState } from "react";
import { activateDevice } from "@/app/actions/device";

export default function ActivateForm() {
  const [state, action, pending] = useActionState(activateDevice, undefined);

  if (state?.step === "done") {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold">You&apos;re all set</h1>
        <p className="mt-3 text-sm text-muted">
          Your {state.deviceLabel} is signing in now. You can close this page.
        </p>
        <Link
          href="/browse"
          className="cv-gradient-bg mt-6 inline-block rounded-md px-6 py-3 text-sm font-semibold text-black"
        >
          Back to Cineverse
        </Link>
      </div>
    );
  }

  if (state?.step === "confirm") {
    return (
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="intent" value="approve" />
        <input type="hidden" name="code" value={state.code} />
        <h1 className="text-2xl font-semibold">Sign in on {state.deviceLabel}?</h1>
        <p className="text-sm text-muted">
          This will sign the device showing code{" "}
          <span className="font-mono font-semibold text-foreground">
            {state.code.slice(0, 4)}-{state.code.slice(4)}
          </span>{" "}
          into your Cineverse account.
        </p>
        <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">
          Only approve if you&apos;re looking at this exact code on a screen you own. If
          someone else asked you to enter it, don&apos;t.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="cv-gradient-bg rounded-md py-3 text-sm font-semibold text-black disabled:opacity-60"
        >
          {pending ? "Approving…" : "Yes, sign it in"}
        </button>
        <Link href="/activate" className="text-center text-sm text-muted hover:text-foreground">
          Cancel
        </Link>
      </form>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="intent" value="check" />
      <h1 className="text-2xl font-semibold">Link your TV</h1>
      <p className="text-sm text-muted">
        Enter the 8-character code shown on your TV or device.
      </p>
      <input
        name="code"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="ABCD-2345"
        className="w-full rounded-md border border-border bg-background px-4 py-3 text-center font-mono text-xl uppercase tracking-[0.2em] outline-none focus:border-accent"
      />
      {state?.step === "enter" && (
        <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg rounded-md py-3 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}
