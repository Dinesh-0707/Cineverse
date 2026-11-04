"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updateContent } from "@/app/actions/admin";
import {
  AssetHiddenInputs,
  AssetRow,
  inputClass,
  smallButton,
  useAssetState,
} from "@/components/admin/ContentAssets";

type Initial = {
  name: string;
  releaseYear: number;
  durationMinutes: number;
  maturityRating: string;
  description: string;
  languages: string;
  genreIds: string[];
  posterUrl: string;
  videoUrl: string;
  trailerUrl: string;
};

export default function ContentEditor({
  titleId,
  singular,
  initial,
  genres,
  cast,
  manageCastHref,
}: {
  titleId: string;
  singular: string;
  initial: Initial;
  genres: { id: string; name: string }[];
  cast: { key: string; name: string; role: string }[];
  manageCastHref: string;
}) {
  const [state, formAction, pending] = useActionState(updateContent.bind(null, titleId), undefined);

  const [name, setName] = useState(initial.name);
  const [year, setYear] = useState(String(initial.releaseYear));
  const [duration, setDuration] = useState(String(initial.durationMinutes));
  const [rating, setRating] = useState(initial.maturityRating);
  const [description, setDescription] = useState(initial.description);
  const [languages, setLanguages] = useState(initial.languages);
  const [genreIds, setGenreIds] = useState(initial.genreIds);
  const [editingBasics, setEditingBasics] = useState(false);
  const [editingInfo, setEditingInfo] = useState(false);

  const assets = useAssetState(
    { poster: initial.posterUrl, video: initial.videoUrl, trailer: initial.trailerUrl },
    "edit"
  );

  const toggleGenre = (id: string) =>
    setGenreIds((ids) => (ids.includes(id) ? ids.filter((g) => g !== id) : [...ids, id]));

  const posterShown = assets.viewUrl("poster");
  const capitalized = `${singular.charAt(0).toUpperCase()}${singular.slice(1)}`;
  const basicsError =
    state?.errors?.name ??
    state?.errors?.releaseYear ??
    state?.errors?.durationMinutes ??
    state?.errors?.maturityRating;

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-4">
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="releaseYear" value={year} />
      <input type="hidden" name="durationMinutes" value={duration} />
      <input type="hidden" name="maturityRating" value={rating} />
      <input type="hidden" name="description" value={description} />
      <input type="hidden" name="languages" value={languages} />
      {genreIds.map((id) => (
        <input key={id} type="hidden" name="genreIds" value={id} />
      ))}
      <AssetHiddenInputs uploaded={assets.uploaded} resets={assets.resets} />

      <div className="flex h-56 items-center justify-center overflow-hidden rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {posterShown ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded or placeholder poster
          <img src={posterShown} alt={`${name} poster`} className="h-full object-contain" />
        ) : (
          <p className="text-sm text-[var(--admin-text-secondary)]">
            Poster will reset to the placeholder when saved.
          </p>
        )}
      </div>

      <section className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <div className="flex items-start justify-between gap-4">
          {editingBasics ? (
            <div className="grid flex-1 gap-3 sm:grid-cols-4">
              <label className="text-xs text-[var(--admin-text-secondary)] sm:col-span-2">
                Title
                <input value={name} onChange={(e) => setName(e.target.value)} className={`mt-1 w-full ${inputClass}`} />
              </label>
              <label className="text-xs text-[var(--admin-text-secondary)]">
                Release year
                <input type="number" value={year} onChange={(e) => setYear(e.target.value)} className={`mt-1 w-full ${inputClass}`} />
              </label>
              <label className="text-xs text-[var(--admin-text-secondary)]">
                Duration (min)
                <input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className={`mt-1 w-full ${inputClass}`} />
              </label>
              <label className="text-xs text-[var(--admin-text-secondary)]">
                Rating
                <input value={rating} onChange={(e) => setRating(e.target.value)} className={`mt-1 w-full ${inputClass}`} />
              </label>
            </div>
          ) : (
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="text-base font-semibold">{name}</span>
              <span className="text-[var(--admin-text-secondary)]">|</span>
              <span>{year}</span>
              <span className="text-[var(--admin-text-secondary)]">|</span>
              <span>{duration} min</span>
              <span className="text-[var(--admin-text-secondary)]">|</span>
              <span>{rating}</span>
            </p>
          )}
          <button type="button" onClick={() => setEditingBasics((v) => !v)} className={smallButton}>
            {editingBasics ? "Done" : "Edit"}
          </button>
        </div>
        {basicsError && (
          <p className="mt-2 text-xs text-[var(--admin-text-secondary)]">{basicsError[0]}</p>
        )}
      </section>

      <section className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-sm font-semibold">Info</h2>
          <button type="button" onClick={() => setEditingInfo((v) => !v)} className={smallButton}>
            {editingInfo ? "Done" : "Edit"}
          </button>
        </div>

        <div className="mt-3 grid gap-3 text-sm">
          <div>
            <span className="text-[var(--admin-text-secondary)]">Cast: </span>
            {cast.length > 0 ? cast.map((c) => `${c.name} (${c.role})`).join(", ") : "None credited"}{" "}
            <Link href={manageCastHref} className="text-[var(--admin-accent)] hover:underline">
              Manage cast
            </Link>
          </div>

          <div>
            <span className="text-[var(--admin-text-secondary)]">Genre: </span>
            {editingInfo ? (
              <span className="mt-1 flex flex-wrap gap-2">
                {genres.length === 0 && (
                  <span className="text-[var(--admin-text-secondary)]">
                    No genres exist yet. Add one under Genres in the sidebar.
                  </span>
                )}
                {genres.map((g) => (
                  <label
                    key={g.id}
                    className="flex items-center gap-2 rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1"
                  >
                    <input
                      type="checkbox"
                      checked={genreIds.includes(g.id)}
                      onChange={() => toggleGenre(g.id)}
                      className="accent-[var(--admin-accent)]"
                    />
                    {g.name}
                  </label>
                ))}
              </span>
            ) : (
              genres.filter((g) => genreIds.includes(g.id)).map((g) => g.name).join(", ") || "None"
            )}
            {state?.errors?.genreIds && (
              <span className="ml-2 text-xs text-[var(--admin-text-secondary)]">{state.errors.genreIds[0]}</span>
            )}
          </div>

          <div>
            <span className="text-[var(--admin-text-secondary)]">Languages available: </span>
            {editingInfo ? (
              <input
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="English, Hindi"
                className={`mt-1 block w-full ${inputClass}`}
              />
            ) : (
              languages || "Not set"
            )}
          </div>

          <div>
            <span className="text-[var(--admin-text-secondary)]">This {singular} is: </span>
            {editingInfo ? (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className={`mt-1 block w-full ${inputClass}`}
              />
            ) : (
              description
            )}
            {state?.errors?.description && (
              <span className="text-xs text-[var(--admin-text-secondary)]">{state.errors.description[0]}</span>
            )}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <AssetRow label="Trailer" uploadLabel="Upload video" accept="video/*" url={assets.viewUrl("trailer")} status={assets.status("trailer")} onFile={(f) => assets.upload("trailer", "video", f)} onDelete={() => assets.remove("trailer", "trailer")} />
        <AssetRow label={`${capitalized} file`} uploadLabel="Upload video" accept="video/*" url={assets.viewUrl("video")} status={assets.status("video")} onFile={(f) => assets.upload("video", "video", f)} onDelete={() => assets.remove("video", `${singular} file`)} />
        <AssetRow label="Poster" uploadLabel="Upload image" accept="image/*" url={assets.viewUrl("poster")} status={assets.status("poster")} onFile={(f) => assets.upload("poster", "image", f)} onDelete={() => assets.remove("poster", "poster")} />
      </section>

      <div className="flex items-center justify-end gap-4">
        {state?.message && (
          <p className="text-sm text-[var(--admin-text-secondary)]" role="status">
            {state.message}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || assets.uploadingCount > 0}
          className="rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-5 py-2.5 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
        >
          {assets.uploadingCount > 0 ? "Uploading…" : pending ? "Saving…" : "Save and Upload"}
        </button>
      </div>
    </form>
  );
}
