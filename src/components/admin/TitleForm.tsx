"use client";

import { useActionState, useState } from "react";
import type { TitleFormState } from "@/lib/definitions";

type Genre = { id: string; name: string };

type InitialValues = {
  name: string;
  type: "MOVIE" | "SERIES";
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

  return (
    <form action={formAction} className="mt-6 flex max-w-2xl flex-col gap-5">
      <Field label="Name" error={state?.errors?.name}>
        <input
          name="name"
          defaultValue={initialValues?.name}
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
      </Field>

      <Field label="Type" error={state?.errors?.type}>
        <select
          name="type"
          defaultValue={initialValues?.type ?? "MOVIE"}
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        >
          <option value="MOVIE">Movie</option>
          <option value="SERIES">Series</option>
        </select>
      </Field>

      <Field label="Description" error={state?.errors?.description}>
        <textarea
          name="description"
          defaultValue={initialValues?.description}
          rows={4}
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Release Year" error={state?.errors?.releaseYear}>
          <input
            name="releaseYear"
            type="number"
            defaultValue={initialValues?.releaseYear ?? new Date().getFullYear()}
            className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
          />
        </Field>
        <Field label="Duration (minutes)" error={state?.errors?.durationMinutes}>
          <input
            name="durationMinutes"
            type="number"
            defaultValue={initialValues?.durationMinutes ?? 90}
            className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
          />
        </Field>
      </div>

      <Field label="Maturity Rating" error={state?.errors?.maturityRating}>
        <input
          name="maturityRating"
          placeholder="e.g. PG-13"
          defaultValue={initialValues?.maturityRating}
          className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
      </Field>

      <Field label="Genres" error={state?.errors?.genreIds}>
        <div className="flex flex-wrap gap-3">
          {genres.map((genre) => (
            <label
              key={genre.id}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm"
            >
              <input
                type="checkbox"
                name="genreIds"
                value={genre.id}
                defaultChecked={initialValues?.genreIds.includes(genre.id)}
                className="accent-accent"
              />
              {genre.name}
            </label>
          ))}
        </div>
      </Field>

      <div className="rounded-lg border border-border p-4">
        <p className="mb-3 text-sm font-medium">Publishing</p>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            name="status"
            defaultChecked={(initialValues?.status ?? "DRAFT") === "PUBLISHED"}
            className="accent-accent"
          />
          Published (visible to viewers). Leave unchecked to stage as a draft.
        </label>
        <div className="mt-3">
          <label className="mb-1.5 block text-xs font-medium text-muted">
            Release date &amp; time (optional — schedule a future release)
          </label>
          <input
            type="datetime-local"
            name="releaseAt"
            defaultValue={
              initialValues?.releaseAt ? toDatetimeLocal(initialValues.releaseAt) : ""
            }
            className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          name="featured"
          defaultChecked={initialValues?.featured}
          className="accent-accent"
        />
        Feature on home page hero
      </label>

      <label className="flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          name="theatreRelease"
          defaultChecked={initialValues?.theatreRelease}
          className="accent-accent"
        />
        Show in Theatre (new release, premium player)
      </label>

      <div className="rounded-lg border border-border p-4">
        <p className="mb-1 text-sm font-medium">Media</p>
        <p className="mb-4 text-xs text-muted">
          Optional — upload your own poster, backdrop, video, or trailer. Anything
          left blank {initialValues ? "keeps its current file" : "gets a placeholder"}.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <UploadField
            label="Poster image"
            name="posterFile"
            accept="image/*"
            previewUrl={initialValues?.posterUrl}
            previewKind="image"
          />
          <UploadField
            label="Backdrop image"
            name="backdropFile"
            accept="image/*"
            previewUrl={initialValues?.backdropUrl}
            previewKind="image"
          />
          <UploadField
            label="Video file"
            name="videoFile"
            accept="video/*"
            previewUrl={initialValues?.videoUrl}
            previewKind="video"
          />
          <UploadField
            label="Trailer file"
            name="trailerFile"
            accept="video/*"
            previewUrl={initialValues?.trailerUrl}
            previewKind="video"
          />
        </div>
      </div>

      {state?.message && (
        <p className="rounded-md bg-accent/10 px-3 py-2 text-sm text-accent">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="cv-gradient-bg mt-2 w-fit rounded-md px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-60"
      >
        {pending ? "Saving…" : submitLabel}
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
      <label className="mb-1.5 block text-sm font-medium text-muted">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-accent">{error[0]}</p>}
    </div>
  );
}

function UploadField({
  label,
  name,
  accept,
  previewUrl,
  previewKind,
}: {
  label: string;
  name: string;
  accept: string;
  previewUrl?: string;
  previewKind: "image" | "video";
}) {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const shown = localPreview ?? previewUrl;

  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      {shown &&
        (previewKind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URLs/uploaded paths, not optimizable by next/image
          <img
            src={shown}
            alt=""
            className="mb-2 h-20 w-full rounded-md border border-border object-cover"
          />
        ) : (
          <video src={shown} muted className="mb-2 h-20 w-full rounded-md border border-border object-cover" />
        ))}
      <input
        type="file"
        name={name}
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0];
          setLocalPreview(file ? URL.createObjectURL(file) : null);
        }}
        className="block w-full text-xs text-muted file:mr-3 file:rounded-md file:border-0 file:bg-border file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-border/70"
      />
    </div>
  );
}
