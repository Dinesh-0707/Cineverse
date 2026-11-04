"use client";

import { deleteTitle } from "@/app/actions/admin";
import SubmitButton from "@/components/SubmitButton";

export default function DeleteTitleButton({
  titleId,
  titleName,
}: {
  titleId: string;
  titleName: string;
}) {
  return (
    <form
      action={deleteTitle}
      onSubmit={(e) => {
        if (!confirm(`Delete "${titleName}"? This can't be undone.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="titleId" value={titleId} />
      <SubmitButton
        pendingLabel="Deleting…"
        className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-4 py-2 text-sm font-medium text-[var(--admin-text-secondary)] hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]"
      >
        Delete Title
      </SubmitButton>
    </form>
  );
}
