"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Camera, Download, Plus, Trash2, X } from "lucide-react";
import type { PartyPhotoView } from "@/lib/parties";
import { resizeImageForUpload } from "@/lib/image-resize";
import { getTheme } from "@/lib/themes";

export function PartyGallery({
  partyId,
  themeId,
  blobAccess,
  initialPhotos,
}: {
  partyId: string;
  themeId: string;
  blobAccess: "public" | "private";
  initialPhotos: PartyPhotoView[];
}) {
  const theme = getTheme(themeId);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [photos, setPhotos] = useState<PartyPhotoView[]>(initialPhotos);
  const [selected, setSelected] = useState<PartyPhotoView | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    setError(null);
    const uploaded: PartyPhotoView[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!file.type.startsWith("image/")) {
        setError(`Skipped ${file.name}: not an image.`);
        continue;
      }

      setUploadStatus(`Uploading ${i + 1} of ${files.length}...`);
      try {
        const resized = await resizeImageForUpload(file);
        const blob = await upload(
          `parties/${partyId}/${Date.now()}-${resized.filename}`,
          resized.blob,
          {
            access: blobAccess,
            handleUploadUrl: `/api/parties/${partyId}/photos/upload`,
          }
        );

        const saveRes = await fetch(`/api/parties/${partyId}/photos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: blob.url,
            width: resized.width,
            height: resized.height,
          }),
        });

        const saved = await saveRes.json().catch(() => ({}));
        if (!saveRes.ok) {
          throw new Error(saved.error || "Could not save photo");
        }
        uploaded.push(saved as PartyPhotoView);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Failed to upload ${file.name}`
        );
      }
    }

    if (uploaded.length > 0) {
      setPhotos((prev) => [...uploaded.reverse(), ...prev]);
    }
    setUploadStatus(null);
  }

  async function handleDelete(photo: PartyPhotoView) {
    setError(null);
    setDeletingId(photo.id);
    const res = await fetch(`/api/parties/${partyId}/photos/${photo.id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    setDeletingId(null);

    if (!res.ok) {
      setError(data.error || "Could not delete photo");
      return;
    }

    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    if (selected?.id === photo.id) {
      setSelected(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm">
        <div>
          <p className="text-sm font-semibold text-emerald-950">
            Party gallery ({photos.length})
          </p>
          <p className="text-xs text-emerald-900/70">
            Photos are resized to 1600 px and location data is removed.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={Boolean(uploadStatus)}
          onClick={() => inputRef.current?.click()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition disabled:opacity-50"
          style={{ backgroundColor: theme.bg, color: theme.fg }}
        >
          <Plus className="h-3.5 w-3.5" />
          {uploadStatus || "Add photos"}
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      ) : null}

      {photos.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-emerald-900/20 bg-white/70 p-8 text-center">
          <Camera className="mx-auto h-7 w-7 text-emerald-900/45" />
          <p className="mt-2 text-sm font-semibold text-emerald-950">
            No photos yet
          </p>
          <p className="mt-1 text-xs text-emerald-900/70">
            Upload pictures from the party to share with approved guests.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelected(photo)}
              className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl bg-emerald-950/10"
            >
              <img
                src={photo.src}
                alt={`Uploaded by ${photo.uploaderName}`}
                loading="lazy"
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs text-white/80">
              By {selected.uploaderName}
            </p>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close photo"
              className="cursor-pointer rounded-full bg-white/10 p-2 hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-hidden py-4">
            <img
              src={selected.src}
              alt={`Uploaded by ${selected.uploaderName}`}
              className="max-h-full max-w-full rounded-xl object-contain"
            />
          </div>

          <div className="flex items-center justify-center gap-3 pb-2">
            <a
              href={selected.downloadSrc}
              download={`daawat-${selected.id}.jpg`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-900"
            >
              <Download className="h-4 w-4" />
              Download
            </a>
            {selected.canDelete ? (
              <button
                type="button"
                disabled={deletingId === selected.id}
                onClick={() => handleDelete(selected)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deletingId === selected.id ? "Deleting..." : "Delete"}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
