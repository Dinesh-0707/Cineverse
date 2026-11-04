"use client";

import { useActionState } from "react";
import SubmitButton from "@/components/SubmitButton";

type Result = void | { error: string };

const FALLBACK_ERROR =
  "That didn't work. It may have changed since this page loaded — refresh and try again.";

export default function ConfirmForm({
  action,
  confirmMessage,
  hiddenFields,
  buttonLabel,
  buttonClassName,
}: {
  action: (formData: FormData) => Result | Promise<Result>;
  confirmMessage: string;
  hiddenFields?: Record<string, string>;
  buttonLabel: string;
  buttonClassName?: string;
}) {
  // A failed action shows its reason right under the button instead of
  // replacing the whole page with the generic error screen.
  const [error, formAction] = useActionState(
    async (_prev: string | null, formData: FormData) => {
      try {
        const result = await action(formData);
        return result && "error" in result ? result.error : null;
      } catch (err) {
        // Redirects and not-found are navigation, not failures.
        const digest = (err as { digest?: string } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_")) throw err;
        return FALLBACK_ERROR;
      }
    },
    null
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {hiddenFields &&
        Object.entries(hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      <SubmitButton className={buttonClassName} pendingLabel="Working…">
        {buttonLabel}
      </SubmitButton>
      {error && (
        <p role="alert" className="mt-1.5 max-w-xs text-xs text-[var(--admin-text-secondary)]">
          {error}
        </p>
      )}
    </form>
  );
}
