"use client";

import { useEffect, useRef } from "react";
import { HONEYPOT_FIELD, STARTED_AT_FIELD } from "@/lib/bot-signals";

// Two invisible fields for the server's bot checks. People never see or fill
// the first; the second records when the form appeared, so a submit that
// arrives faster than anyone could type can be refused.
export default function BotTrap() {
  const startedAt = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startedAt.current) startedAt.current.value = String(Date.now());
  }, []);

  return (
    <>
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Leave this field empty
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      {/* No value prop on purpose: React would rewrite a hidden input back to its
          default on every re-render (for example while typing in another field),
          wiping the timestamp and making real visitors look like bots. */}
      <input ref={startedAt} type="hidden" name={STARTED_AT_FIELD} />
    </>
  );
}
