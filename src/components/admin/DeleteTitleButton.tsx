"use client";

import { deleteTitle } from "@/app/actions/admin";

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
      <button
        type="submit"
        className="rounded-md border border-border px-5 py-2.5 text-sm font-medium text-muted hover:border-accent hover:text-accent"
      >
        Delete Title
      </button>
    </form>
  );
}
