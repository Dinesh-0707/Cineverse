import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "video/ogg"]);

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/ogg": ".ogv",
};

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_VIDEO_BYTES = 250 * 1024 * 1024; // 250MB

export type UploadKind = "image" | "video";

export function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.size > 0;
}

export async function saveUpload(
  file: File,
  kind: UploadKind,
  subdir: string
): Promise<{ url?: string; error?: string }> {
  const allowedTypes = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
  const maxBytes = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;

  if (!allowedTypes.has(file.type)) {
    return {
      error: `Unsupported ${kind} type: ${file.type || "unknown"}.`,
    };
  }
  if (file.size > maxBytes) {
    return {
      error: `${kind === "image" ? "Image" : "Video"} is too large (max ${Math.round(
        maxBytes / (1024 * 1024)
      )}MB).`,
    };
  }

  const ext = EXT_BY_TYPE[file.type] ?? "";
  const filename = `${randomUUID()}${ext}`;

  try {
    // Vercel's serverless filesystem is read-only outside /tmp, so once a
    // Blob store token is configured, upload there instead of writing to
    // public/uploads, which only works when there's a real local disk.
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`${subdir}/${filename}`, file, {
        access: "public",
        contentType: file.type,
      });
      return { url: blob.url };
    }

    const dir = path.join(UPLOAD_ROOT, subdir);
    await mkdir(dir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, filename), bytes);

    return { url: `/uploads/${subdir}/${filename}` };
  } catch (err) {
    console.error("Upload failed:", err);
    return { error: "Upload failed. Please try again or leave this field blank." };
  }
}
