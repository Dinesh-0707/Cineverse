"use client";

import { useFormStatus } from "react-dom";

// A submit button that shows it's working and can't be pressed twice. Use it
// inside any <form action={serverAction}>: it reads the surrounding form's
// pending state, so no extra wiring is needed.
export default function SubmitButton({
  children,
  pendingLabel,
  className,
  disabled,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className={`${className ?? ""} disabled:cursor-wait disabled:opacity-60`}
    >
      {pending ? (pendingLabel ?? "Working…") : children}
    </button>
  );
}
