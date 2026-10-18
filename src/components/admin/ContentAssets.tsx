"use client";

import { useState } from "react";

export type AssetKey = "poster" | "video" | "trailer";

export const inputClass =
  "rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--admin-accent)]";
export const smallButton =
  "inline-flex items-center rounded-[var(--admin-radius)] border border-[var(--admin-border)] px-3 py-1 text-sm hover:border-[var(--admin-accent)] hover:text-[var(--admin-accent)]";

// Shared by the Content detail screen ("edit") and the Upload New screen
// ("create"). Files are uploaded straight away to /api/admin/uploads; the
// form then only submits the resulting URLs. In "edit" mode, Delete flags an
// asset to fall back to its placeholder on save (a title can't have no
// poster/video/trailer); in "create" mode there's nothing to fall back from,
// so Delete just discards the pending upload.
export function useAssetState(
  current: Record<AssetKey, string>,
  mode: "edit" | "create"
) {
  const [uploaded, setUploaded] = useState<Record<AssetKey, string>>({
    poster: "",
    video: "",
    trailer: "",
  });
  const [resets, setResets] = useState<Record<AssetKey, boolean>>({
    poster: false,
    video: false,
    trailer: false,
  });
  const [errors, setErrors] = useState<Record<AssetKey, string | null>>({
    poster: null,
    video: null,
    trailer: null,
  });
  const [uploadingCount, setUploadingCount] = useState(0);

  const viewUrl = (key: AssetKey) => uploaded[key] || (resets[key] ? "" : current[key]);

  async function upload(key: AssetKey, kind: "image" | "video", file: File) {
    setErrors((e) => ({ ...e, [key]: null }));
    setUploadingCount((c) => c + 1);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", kind);
      const res = await fetch("/api/admin/uploads", { method: "POST", body });
      const data: { url?: string; error?: string } | null = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        setErrors((e) => ({ ...e, [key]: data?.error ?? "Upload failed. Please try again." }));
      } else {
        setUploaded((u) => ({ ...u, [key]: data.url! }));
        setResets((r) => ({ ...r, [key]: false }));
      }
    } catch {
      setErrors((e) => ({ ...e, [key]: "Upload failed. Please try again." }));
    } finally {
      setUploadingCount((c) => c - 1);
    }
  }

  function remove(key: AssetKey, label: string) {
    if (mode === "edit") {
      if (!confirm(`Delete the ${label}? It goes back to the default placeholder when you save.`)) {
        return;
      }
      setResets((r) => ({ ...r, [key]: true }));
    }
    setUploaded((u) => ({ ...u, [key]: "" }));
    setErrors((e) => ({ ...e, [key]: null }));
  }

  function status(key: AssetKey) {
    if (errors[key]) return errors[key];
    if (uploaded[key]) return "New file ready. Click “Save and Upload”.";
    if (resets[key]) return "Will reset to the placeholder when saved.";
    return null;
  }

  return { uploaded, resets, uploadingCount, viewUrl, upload, remove, status };
}

export function AssetHiddenInputs({
  uploaded,
  resets,
}: {
  uploaded: Record<AssetKey, string>;
  resets: Record<AssetKey, boolean>;
}) {
  return (
    <>
      <input type="hidden" name="posterUrl" value={uploaded.poster} />
      <input type="hidden" name="videoUrl" value={uploaded.video} />
      <input type="hidden" name="trailerUrl" value={uploaded.trailer} />
      <input type="hidden" name="resetPoster" value={resets.poster ? "1" : ""} />
      <input type="hidden" name="resetVideo" value={resets.video ? "1" : ""} />
      <input type="hidden" name="resetTrailer" value={resets.trailer ? "1" : ""} />
    </>
  );
}

export function AssetRow({
  label,
  uploadLabel,
  accept,
  url,
  status,
  onFile,
  onDelete,
}: {
  label: string;
  uploadLabel: string;
  accept: string;
  url: string;
  status: string | null;
  onFile: (file: File) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="w-28 shrink-0 font-medium">{label}</span>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className={smallButton}>
          View
        </a>
      ) : (
        <span className={`${smallButton} cursor-not-allowed opacity-50`} aria-disabled="true">
          View
        </span>
      )}
      <label
        className={`${smallButton} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--admin-focus-ring)]`}
      >
        {uploadLabel}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </label>
      <button type="button" onClick={onDelete} className={smallButton}>
        Delete
      </button>
      {status && <span className="text-xs text-[var(--admin-text-secondary)]">{status}</span>}
    </div>
  );
}
