"use client";

import { useActionState, useState } from "react";
import type { TitleFormState } from "@/lib/definitions";
import { CONTENT_CATEGORIES, type ContentCategoryValue } from "@/lib/content-categories";

type Genre = { id: string; name: string };

type InitialValues = {
  name: string;
  type: "MOVIE" | "SERIES";
  category: ContentCategoryValue;
  status: "DRAFT" | "PUBLISHED";
  releaseAt: Date;
  description: string;
  releaseYear: number;
  maturityRating: string;
  durationMinutes: number;
  featured: boolean;
  theatreRelease: boolean;
  genreIds: string[];
  posterUrl?: string;
  backdropUrl?: string;
  videoUrl?: string;
  trailerUrl?: string;
};

const inputClass =
  "w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";

function toDatetimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function TitleForm({
  genres,
  action,
  initialValues,
  submitLabel,
}: {
  genres: Genre[];
  action: (state: TitleFormState, formData: FormData) => Promise<TitleFormState>;
  initialValues?: InitialValues;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [uploadingCount, setUploadingCount] = useState(0);
  const bumpUploading = (delta: number) => setUploadingCount((c) => c + delta);

  return (
    <form action={formAction} className="mt-6 flex max-w-2xl flex-col gap-5">
      <Field label="Name" error={state?.errors?.name}>
        <input name="name" defaultValue={initialValues?.name} className={inputClass} />
      </Field>

      <Field label="Category" error={state?.errors?.category}>
        <select
          name="category"
          defaultValue={initialValues?.category ?? "MOVIE"}
          className={inputClass}
        >
          {CONTENT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.plural}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Type" error={state?.errors?.type}>
        <select name="type" defaultValue={initialValues?.type ?? "MOVIE"} className={inputClass}>
          <option value="MOVIE">Movie</option>
          <option value="SERIES">Series</option>
        </select>
      </Field>

      <Field label="Description" error={state?.errors?.description}>
        <textarea
          name="description"
          defaultValue={initialValues?.description}
          rows={4}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Release Year" error={state?.errors?.releaseYear}>
          <input
            name="releaseYear"
            type="number"
            defaultValue={initialValues?.releaseYear ?? new Date().getFullYear()}
            className={inputClass}
          />
        </Field>
        <Field label="Duration (minutes)" error={state?.errors?.durationMinutes}>
          <input
            name="durationMinutes"
            type="number"
            defaultValue={initialValues?.durationMinutes ?? 90}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Maturity Rating" error={state?.errors?.maturityRating}>
        <input
          name="maturityRating"
          placeholder="e.g. PG-13"
          defaultValue={initialValues?.maturityRating}
          className={inputClass}
        />
      </Field>

      <Field label="Genres" error={state?.errors?.genreIds}>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => (
            <label
              key={genre.id}
              className="flex items-center gap-2 rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1.5 text-sm"
            >
              <input
                type="checkbox"
                name="genreIds"
                value={genre.id}
                defaultChecked={initialValues?.genreIds.includes(genre.id)}
                className="accent-[var(--admin-accent)]"
              />
              {genre.name}
            </label>
          ))}
        </div>
      </Field>

      <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] p-4">
        <p className="mb-3 text-sm font-medium">Publishing</p>
        <label className="flex items-center gap-2 text-sm text-[var(--admin-text-secondary)]">
          <input
            type="checkbox"
            name="status"
            defaultChecked={(initialValues?.status ?? "DRAFT") === "PUBLISHED"}
            className="accent-[var(--admin-accent)]"
          />
          Published (visible to viewers). Leave unchecked to stage as a draft.
        </label>
        <div className="mt-3">
          <label className="mb-1.5 block text-xs font-medium text-[var(--admin-text-secondary)]">
            Release date &amp; time (optional — schedule a future release)
          </label>
          <input
            type="datetime-local"
            name="releaseAt"
            defaultValue={
              initialValues?.releaseAt ? toDatetimeLocal(initialValues.releaseAt) : ""
            }
            className={inputClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-[var(--admin-text-secondary)]">
        <input
          type="checkbox"
          name="featured"
          defaultChecked={initialValues?.featured}
          className="accent-[var(--admin-accent)]"
        />
        Feature on home page hero
      </label>

      <label className="flex items-center gap-2 text-sm text-[var(--admin-text-secondary)]">
        <input
          type="checkbox"
          name="theatreRelease"
          defaultChecked={initialValues?.theatreRelease}
          className="accent-[var(--admin-accent)]"
        />
        Show in Theatre (new release, premium player)
      </label>

      <div className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] p-4">
        <p className="mb-1 text-sm font-medium">Media</p>
        <p className="mb-4 text-xs text-[var(--admin-text-secondary)]">
          Optional — upload your own poster, backdrop, video, or trailer. Anything
          left blank {initialValues ? "keeps its current file" : "gets a placeholder"}.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <UploadField
            label="Poster image"
            urlFieldName="posterUrl"
            kind="image"
            accept="image/*"
            previewUrl={initialValues?.posterUrl}
            previewKind="image"
            onUploadingChange={bumpUploading}
          />
          <UploadField
            label="Backdrop image"
            urlFieldName="backdropUrl"
            kind="image"
            accept="image/*"
            previewUrl={initialValues?.backdropUrl}
            previewKind="image"
            onUploadingChange={bumpUploading}
          />
          <UploadField
            label="Video file"
            urlFieldName="videoUrl"
            kind="video"
            accept="video/*"
            previewUrl={initialValues?.videoUrl}
            previewKind="video"
            onUploadingChange={bumpUploading}
          />
          <UploadField
            label="Trailer file"
            urlFieldName="trailerUrl"
            kind="video"
            accept="video/*"
            previewUrl={initialValues?.trailerUrl}
            previewKind="video"
            onUploadingChange={bumpUploading}
          />
        </div>
      </div>

      {state?.message && (
        <p className="rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-[var(--admin-text-secondary)]">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || uploadingCount > 0}
        className="mt-2 w-fit rounded-[var(--admin-radius)] bg-[var(--admin-accent)] px-5 py-2.5 text-sm font-medium text-[var(--admin-accent-text)] hover:bg-[var(--admin-accent-hover)] disabled:opacity-60"
      >
        {uploadingCount > 0 ? "Uploading…" : pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-[var(--admin-text-secondary)]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{error[0]}</p>}
    </div>
  );
}

function UploadField({
  label,
  urlFieldName,
  kind,
  accept,
  previewUrl,
  previewKind,
  onUploadingChange,
}: {
  label: string;
  urlFieldName: string;
  kind: "image" | "video";
  accept: string;
  previewUrl?: string;
  previewKind: "image" | "video";
  onUploadingChange: (delta: number) => void;
}) {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const shown = localPreview ?? previewUrl;

  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[var(--admin-text-secondary)]">
        {label}
      </label>
      {shown &&
        (previewKind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URLs/uploaded paths, not optimizable by next/image
          <img
            src={shown}
            alt=""
            className="mb-2 h-20 w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] object-cover"
          />
        ) : (
          <video
            src={shown}
            muted
            className="mb-2 h-20 w-full rounded-[var(--admin-radius)] border border-[var(--admin-border)] object-cover"
          />
        ))}
      <input
        type="file"
        accept={accept}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;

          setLocalPreview(URL.createObjectURL(file));
          setUploadedUrl("");
          setError(null);
          onUploadingChange(1);
          try {
            const body = new FormData();
            body.set("file", file);
            body.set("kind", kind);
            const res = await fetch("/api/admin/uploads", { method: "POST", body });
            const data: { url?: string; error?: string } | null = await res
              .json()
              .catch(() => null);
            if (!res.ok || !data?.url) {
              setError(data?.error ?? "Upload failed. Please try again.");
            } else {
              setUploadedUrl(data.url);
            }
          } catch {
            setError("Upload failed. Please try again.");
          } finally {
            onUploadingChange(-1);
          }
        }}
        className="block w-full text-xs text-[var(--admin-text-secondary)] file:mr-3 file:rounded-[var(--admin-radius)] file:border-0 file:bg-[var(--admin-border)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--admin-text)] hover:file:opacity-80"
      />
      <input type="hidden" name={urlFieldName} value={uploadedUrl} />
      {error && <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">{error}</p>}
    </div>
  );
}
