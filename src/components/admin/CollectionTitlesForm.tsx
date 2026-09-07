import { updateCollectionTitles } from "@/app/actions/admin";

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
      <div className="flex flex-wrap gap-3">
        {titles.map((title) => (
          <label
            key={title.id}
            className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm"
          >
            <input
              type="checkbox"
              name="titleIds"
              value={title.id}
              defaultChecked={selectedTitleIds.includes(title.id)}
              className="accent-accent"
            />
            {title.name}
          </label>
        ))}
      </div>

      <button
        type="submit"
        className="cv-gradient-bg mt-6 rounded-md px-6 py-2.5 text-sm font-semibold text-black"
      >
        Save Titles
      </button>
    </form>
  );
}
