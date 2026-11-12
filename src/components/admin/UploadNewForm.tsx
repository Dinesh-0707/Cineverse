"use client";

import { useActionState } from "react";
import { createContent } from "@/app/actions/admin";
import { CONTENT_CATEGORIES } from "@/lib/content-categories";
import {
  AssetHiddenInputs,
  AssetRow,
  inputClass,
  useAssetState,
} from "@/components/admin/ContentAssets";

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string[];
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[var(--admin-text-secondary)]">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-[var(--admin-text-secondary)]">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-[var(--admin-text-secondary)]">{error[0]}</span>}
    </label>
  );
}

export default function UploadNewForm({ genres }: { genres: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createContent, undefined);
  const assets = useAssetState({ poster: "", video: "", trailer: "" }, "create");

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-5 rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5">
      <AssetHiddenInputs uploaded={assets.uploaded} resets={assets.resets} />

      <Field label="Content type" error={state?.errors?.category}>
        <select name="category" defaultValue="MOVIE" className={`w-full ${inputClass}`}>
          {CONTENT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.plural}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Title" error={state?.errors?.name}>
        <input name="name" className={`w-full ${inputClass}`} />
      </Field>

      <Field label="Cast" error={state?.errors?.cast} hint="One name per line, or separated by commas.">
        <textarea name="cast" rows={3} className={`w-full ${inputClass}`} />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-[var(--admin-text-secondary)]">Genre</legend>
        {genres.length === 0 && (
          <p className="text-sm text-[var(--admin-text-secondary)]">
            No genres yet. Add one under Genres in the sidebar, then come back.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <label
              key={g.id}
              className="flex items-center gap-2 rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1.5 text-sm"
            >
              <input type="checkbox" name="genreIds" value={g.id} className="accent-[var(--admin-accent)]" />
              {g.name}
            </label>
          ))}
        </div>
        {state?.errors?.genreIds && (
          <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{state.errors.genreIds[0]}</p>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Duration (minutes)" error={state?.errors?.durationMinutes}>
          <input name="durationMinutes" type="number" min={1} className={`w-full ${inputClass}`} />
        </Field>
        <Field label="Rating" error={state?.errors?.maturityRating}>
          <input name="maturityRating" placeholder="e.g. PG-13" className={`w-full ${inputClass}`} />
        </Field>
      </div>

      <Field label="Languages available" error={state?.errors?.languages} hint="Separated by commas, e.g. English, Hindi.">
        <input name="languages" className={`w-full ${inputClass}`} />
      </Field>

      <Field label="One-line story" error={state?.errors?.description}>
        <input name="description" className={`w-full ${inputClass}`} />
      </Field>

      <div className="flex flex-col gap-3 border-t border-[var(--admin-border)] pt-5">
        <AssetRow label="Trailer" uploadLabel="Upload video" accept="video/*" url={assets.viewUrl("trailer")} status={assets.status("trailer")} onFile={(f) => assets.upload("trailer", "video", f)} onDelete={() => assets.remove("trailer", "trailer")} />
        <AssetRow label="Movie file" uploadLabel="Upload video" accept="video/*" url={assets.viewUrl("video")} status={assets.status("video")} onFile={(f) => assets.upload("video", "video", f)} onDelete={() => assets.remove("video", "video file")} />
        <AssetRow label="Poster" uploadLabel="Upload image" accept="image/*" url={assets.viewUrl("poster")} status={assets.status("poster")} onFile={(f) => assets.upload("poster", "image", f)} onDelete={() => assets.remove("poster", "poster")} />
        <p className="text-xs text-[var(--admin-text-secondary)]">
          Anything you don&apos;t upload gets a placeholder you can replace later.
        </p>
      </div>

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
          {assets.uploadingCount > 0 ? "Uploading…" : pending ? "Saving…" : "Save and upload"}
        </button>
      </div>
    </form>
  );
}
