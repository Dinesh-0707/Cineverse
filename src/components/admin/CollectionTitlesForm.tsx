import { updateCollectionTitles } from "@/app/actions/admin";
import SubmitButton from "@/components/SubmitButton";

type Title = { id: string; name: string };

export default function CollectionTitlesForm({
  collectionId,
  titles,
  selectedTitleIds,
}: {
  collectionId: string;
  titles: Title[];
  selectedTitleIds: string[];
}) {
  const boundAction = updateCollectionTitles.bind(null, collectionId);

  return (
    <form action={boundAction} className="mt-6 max-w-2xl">
      <div className="flex flex-wrap gap-2">
        {titles.map((title) => (
          <label
            key={title.id}
            className="flex items-center gap-2 rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1.5 text-sm"
          >
            <input
              type="checkbox"
              name="titleIds"
              value={title.id}
              defaultChecked={selectedTitleIds.includes(title.id)}
              className="accent-[var(--admin-accent)]"
            />
            {title.name}
          </label>
        ))}
      </div>

      <SubmitButton
        pendingLabel="Saving…"
        className="mt-6 rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-5 py-2 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)]"
      >
        Save Titles
      </SubmitButton>
    </form>
  );
}
