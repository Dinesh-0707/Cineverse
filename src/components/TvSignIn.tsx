"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { startDeviceLogin } from "@/app/actions/device";

const POLL_MS = 3000;

type Phase =
  | { kind: "loading" }
  | { kind: "ready"; userCode: string; pollToken: string; expiresAt: number }
  | { kind: "expired" }
  | { kind: "error"; message: string };

export default function TvSignIn() {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const startedRef = useRef(false);

  async function request() {
    try {
      const result = await startDeviceLogin();
      setPhase("error" in result ? { kind: "error", message: result.error } : { kind: "ready", ...result });
    } catch {
      setPhase({ kind: "error", message: "Something went wrong. Please try again." });
    }
  }

  useEffect(() => {
    // Guard against React Strict Mode's dev-only double mount issuing (and
    // orphaning) a second code.
    if (startedRef.current) return;
    startedRef.current = true;
    void request();
  }, []);

  const pollToken = phase.kind === "ready" ? phase.pollToken : null;
  const expiresAt = phase.kind === "ready" ? phase.expiresAt : 0;

  useEffect(() => {
    if (!pollToken) return;

    const interval = setInterval(async () => {
      if (Date.now() > expiresAt) {
        setPhase({ kind: "expired" });
        return;
      }
      try {
        const res = await fetch("/api/device/poll", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pollToken }),
        });
        if (res.status === 410) {
          setPhase({ kind: "expired" });
          return;
        }
        const data: { status?: string } = await res.json();
        if (data.status === "approved") {
          clearInterval(interval);
          // Full navigation, not router.push — the session cookie was just
          // set by the poll response and the next page must see it.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard navigation so the next request carries the new cookie
          window.location.assign("/profiles");
        }
      } catch {
        // Transient network blip — the next tick retries.
      }
    }, POLL_MS);

    return () => clearInterval(interval);
  }, [pollToken, expiresAt]);

  function retry() {
    setPhase({ kind: "loading" });
    void request();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12 text-center">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(232,185,35,0.18),_transparent_55%)]" />
      <div className="w-full max-w-3xl">
        <p className="text-3xl font-bold cv-gradient-text sm:text-4xl">CINEVERSE</p>

        {phase.kind === "loading" && (
          <p className="mt-12 text-xl text-muted">Getting your code…</p>
        )}

        {phase.kind === "ready" && (
          <>
            <h1 className="mt-10 text-2xl font-semibold sm:text-4xl">Sign in with your phone</h1>
            <ol className="mx-auto mt-8 max-w-xl space-y-3 text-left text-lg text-muted sm:text-2xl">
              <li>
                1. On your phone, go to{" "}
                <span className="font-semibold text-foreground">
                  {window.location.host}/activate
                </span>
              </li>
              <li>2. Sign in if asked, then enter this code:</li>
            </ol>
            <p
              className="mt-8 select-all font-mono text-5xl font-black tracking-[0.25em] text-accent sm:text-7xl"
              aria-label={`Your code is ${phase.userCode.replace("-", " ")}`}
            >
              {phase.userCode}
            </p>
            <p className="mt-8 text-base text-muted sm:text-xl">
              Waiting for approval… this screen signs in automatically.
            </p>
          </>
        )}

        {phase.kind === "expired" && (
          <>
            <h1 className="mt-10 text-2xl font-semibold sm:text-4xl">That code expired</h1>
            <button
              onClick={retry}
              autoFocus
              className="cv-gradient-bg mt-8 rounded-md px-10 py-4 text-xl font-semibold text-black"
            >
              Get a new code
            </button>
          </>
        )}

        {phase.kind === "error" && (
          <>
            <h1 className="mt-10 text-2xl font-semibold sm:text-4xl">{phase.message}</h1>
            <button
              onClick={retry}
              autoFocus
              className="cv-gradient-bg mt-8 rounded-md px-10 py-4 text-xl font-semibold text-black"
            >
              Try again
            </button>
          </>
        )}

        <p className="mt-16 text-base text-muted">
          <Link href="/login" className="hover:text-foreground hover:underline">
            Prefer to type your email and password instead?
          </Link>
        </p>
      </div>
    </div>
  );
}
