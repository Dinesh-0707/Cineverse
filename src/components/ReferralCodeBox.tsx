"use client";

import { useState } from "react";
import { generateReferralCode } from "@/app/actions/subscription";

export default function ReferralCodeBox({
  code,
  discountPercent,
}: {
  code: string | null;
  discountPercent: number;
}) {
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    setPending(true);
    await generateReferralCode();
    setPending(false);
  }

  async function handleCopy() {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!code) {
    return (
      <button
        onClick={handleGenerate}
        disabled={pending}
        className="cv-gradient-bg rounded-md px-4 py-2 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Generating…" : "Generate My Referral Code"}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="rounded-md border border-accent/40 bg-accent/10 px-4 py-2 font-mono text-sm text-accent">
        {code}
      </span>
      <button
        onClick={handleCopy}
        className="rounded-md border border-border px-4 py-2 text-sm hover:border-foreground"
      >
        {copied ? "Copied!" : "Copy Code"}
      </button>
      <span className="text-xs text-muted">
        Friends get {discountPercent}% off with this code.
      </span>
    </div>
  );
}
