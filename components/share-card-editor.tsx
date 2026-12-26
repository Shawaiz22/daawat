"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, ImagePlus, Save, Share2, Sparkles, X } from "lucide-react";
import { getPatternBackground, getTheme } from "@/lib/themes";

interface StickerItem {
  emoji: string;
  x: number;
  y: number;
}

const PRESET_TITLES = [
  "Biryani Minister",
  "Chai Sommelier",
  "Dessert Boss",
  "Starter Specialist",
  "Chief Vibe Officer",
];

const STICKER_PALETTE = ["✨", "🍛", "🎉", "🔥", "🫖", "🍰", "🌙", "🥳"];

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1920;
const PREVIEW_SCALE = 0.28; // 302.4 x 537.6 px preview

export function ShareCardEditor({
  partyId,
  partyName,
  partyStartsAt,
  themeId,
  patternId,
  guestName,
  dishName,
  initialPhotoDataUrl,
  initialCardTitle,
  initialStickers,
}: {
  partyId: string;
  partyName: string;
  partyStartsAt: string;
  themeId: string;
  patternId: string;
  guestName: string;
  dishName: string;
  initialPhotoDataUrl: string | null;
  initialCardTitle: string;
  initialStickers: StickerItem[];
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragIndexRef = useRef<number | null>(null);

  const [cardTitle, setCardTitle] = useState(
    initialCardTitle || "Biryani Minister"
  );
  const [stickers, setStickers] = useState<StickerItem[]>(initialStickers);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(
    initialPhotoDataUrl
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = getTheme(themeId);
  const patternBg = getPatternBackground(patternId, theme.patternColor);

  const formattedDate = new Date(partyStartsAt).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

  function addSticker(emoji: string) {
    if (stickers.length >= 5) return;
    const offset = stickers.length * 8;
    setStickers((prev) => [
      ...prev,
      { emoji, x: Math.min(82, 20 + offset), y: Math.min(82, 22 + offset) },
    ]);
  }

  function removeSticker(index: number) {
    setStickers((prev) => prev.filter((_, i) => i !== index));
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const idx = dragIndexRef.current;
    if (idx === null || !previewWrapRef.current) return;
    const rect = previewWrapRef.current.getBoundingClientRect();
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
    setStickers((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, x, y } : s))
    );
  }

  function handlePointerUp() {
    dragIndexRef.current = null;
  }

  async function saveCustomization() {
    setError(null);
    setSavedNotice(false);
    setSaving(true);
    const res = await fetch(`/api/parties/${partyId}/card`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardTitle, stickers }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Could not save card");
      return;
    }
    setSavedNotice(true);
  }

  async function exportCardPng(): Promise<string> {
    if (!cardRef.current) {
      throw new Error("Card is not ready");
    }
    // Warm-up pass helps Safari decode embedded data-URL images reliably.
    await toPng(cardRef.current, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      pixelRatio: 1,
      cacheBust: true,
      style: { transform: "scale(1)", transformOrigin: "top left" },
    });
    return toPng(cardRef.current, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      pixelRatio: 1,
      cacheBust: true,
      style: { transform: "scale(1)", transformOrigin: "top left" },
    });
  }

  async function handleDownload() {
    setError(null);
    setExporting(true);
    try {
      const dataUrl = await exportCardPng();
      const link = document.createElement("a");
      link.download = "daawat-card.png";
      link.href = dataUrl;
      link.click();
    } catch {
      setError("Could not export image. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function handleShare() {
    setError(null);
    setExporting(true);
    try {
      const dataUrl = await exportCardPng();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "daawat-card.png", { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          files: [file],
          title: partyName,
          text: `${guestName} — ${cardTitle || "Guest"} at ${partyName}`,
        });
      } else {
        const link = document.createElement("a");
        link.download = "daawat-card.png";
        link.href = dataUrl;
        link.click();
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User cancelled share sheet
      } else {
        setError("Could not share image. Try Download instead.");
      }
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-semibold text-emerald-950">
            <Sparkles className="h-4 w-4 text-amber-600" />
            Share card
          </h2>
          <p className="text-xs text-emerald-900/70">
            Portrait 1080 × 1920 card. Drag stickers to move them.
          </p>
        </div>
        <button
          type="button"
          onClick={saveCustomization}
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-900/20 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-950/5 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>

      {/* Scaled 1080x1920 Card Preview */}
      <div className="flex justify-center">
        <div
          ref={previewWrapRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative overflow-hidden rounded-3xl shadow-lg touch-none select-none"
          style={{
            width: Math.round(CARD_WIDTH * PREVIEW_SCALE),
            height: Math.round(CARD_HEIGHT * PREVIEW_SCALE),
          }}
        >
          <div
            ref={cardRef}
            style={{
              width: CARD_WIDTH,
              height: CARD_HEIGHT,
              transform: `scale(${PREVIEW_SCALE})`,
              transformOrigin: "top left",
              backgroundColor: theme.bg,
              color: theme.fg,
              backgroundImage: patternBg,
              backgroundRepeat: "repeat",
            }}
            className="relative flex flex-col justify-between p-[88px]"
          >
            <div className="flex items-center justify-between">
              <span
                className="rounded-full px-8 py-3 text-[34px] font-bold tracking-wide"
                style={{ backgroundColor: theme.accent, color: theme.accentFg }}
              >
                DAAWAT
              </span>
              <span
                className="text-[32px] font-medium"
                style={{ color: theme.mutedFg }}
              >
                {formattedDate}
              </span>
            </div>

            <div className="flex flex-col items-center text-center">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt={guestName}
                  className="h-[420px] w-[420px] rounded-full border-[14px] object-cover shadow-2xl"
                  style={{ borderColor: theme.accent }}
                />
              ) : (
                <div
                  className="flex h-[420px] w-[420px] items-center justify-center rounded-full border-[14px] text-[150px] font-bold shadow-2xl"
                  style={{
                    borderColor: theme.accent,
                    backgroundColor: theme.surface,
                    color: theme.surfaceFg,
                  }}
                >
                  {guestName[0]?.toUpperCase() || "G"}
                </div>
              )}

              <p
                className="mt-12 rounded-full px-10 py-4 text-[40px] font-bold"
                style={{ backgroundColor: theme.accent, color: theme.accentFg }}
              >
                {cardTitle.trim() || "Honored Guest"}
              </p>

              <h3 className="mt-8 text-[74px] font-extrabold leading-tight">
                {guestName}
              </h3>

              {dishName ? (
                <div
                  className="mt-10 rounded-[36px] px-12 py-7"
                  style={{
                    backgroundColor: theme.surface,
                    color: theme.surfaceFg,
                  }}
                >
                  <p className="text-[28px] font-semibold uppercase tracking-widest opacity-65">
                    Bringing to the table
                  </p>
                  <p className="mt-2 text-[44px] font-bold">{dishName}</p>
                </div>
              ) : null}
            </div>

            <div className="text-center">
              <p
                className="text-[36px] font-semibold"
                style={{ color: theme.mutedFg }}
              >
                {partyName}
              </p>
            </div>

            {/* Stickers */}
            {stickers.map((s, idx) => (
              <div
                key={`${s.emoji}-${idx}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragIndexRef.current = idx;
                }}
                style={{
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className="group absolute cursor-grab active:cursor-grabbing select-none text-[110px] leading-none"
              >
                <span>{s.emoji}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-emerald-950">
            Card title
          </label>
          <input
            type="text"
            maxLength={40}
            value={cardTitle}
            onChange={(e) => setCardTitle(e.target.value)}
            placeholder="Biryani Minister"
            className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950 outline-none focus:border-emerald-900"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESET_TITLES.map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => setCardTitle(title)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  cardTitle === title
                    ? "bg-emerald-900 text-amber-50"
                    : "bg-emerald-950/5 text-emerald-950 hover:bg-emerald-950/10"
                }`}
              >
                {title}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-950">
              Stickers ({stickers.length}/5)
            </span>
            {stickers.length > 0 ? (
              <div className="flex items-center gap-1">
                {stickers.map((s, idx) => (
                  <button
                    key={`rm-${idx}`}
                    type="button"
                    onClick={() => removeSticker(idx)}
                    title={`Remove ${s.emoji}`}
                    className="inline-flex cursor-pointer items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-xs text-rose-800"
                  >
                    <span>{s.emoji}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {STICKER_PALETTE.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={stickers.length >= 5}
                onClick={() => addSticker(emoji)}
                className="cursor-pointer rounded-xl border border-emerald-900/15 bg-[#fbf7ef] px-2.5 py-1.5 text-base transition hover:bg-emerald-950/5 disabled:opacity-40"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-900/20 px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-950/5"
          >
            <ImagePlus className="h-4 w-4" />
            Replace photo
          </button>
        </div>

        {savedNotice ? (
          <p className="text-xs font-medium text-emerald-800">
            Card customization saved.
          </p>
        ) : null}

        {error ? (
          <p className="text-xs text-rose-700">{error}</p>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownload}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-emerald-900/20 bg-white px-4 py-3 text-xs font-semibold text-emerald-950 hover:bg-emerald-950/5 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "Download"}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleShare}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-900 px-4 py-3 text-xs font-semibold text-amber-50 hover:bg-emerald-800 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
        </div>
      </div>
    </section>
  );
}
