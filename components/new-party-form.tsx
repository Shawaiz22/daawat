"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, MapPin } from "lucide-react";
import {
  PATTERNS,
  PATTERN_IDS,
  THEMES,
  THEME_IDS,
  getTheme,
} from "@/lib/themes";
import { createPartySchema, type CreatePartyInput } from "@/lib/validators";
import { ThemeSurface } from "@/components/theme-surface";

export function NewPartyForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreatePartyInput>({
    resolver: zodResolver(createPartySchema),
    defaultValues: {
      name: "",
      startsAt: "",
      venue: "",
      note: "",
      themeId: "mehfil",
      patternId: "jaali",
    },
  });

  const watched = useWatch({ control });
  const activeTheme = getTheme(watched.themeId);

  async function onSubmit(values: CreatePartyInput) {
    setServerError(null);
    const isoStartsAt = new Date(values.startsAt).toISOString();

    const res = await fetch("/api/parties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, startsAt: isoStartsAt }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(data.error || "Could not create party");
      return;
    }

    router.push(`/p/${data.id}/host`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Live Theme Preview */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-900/70">
          Live invite preview
        </p>
        <ThemeSurface
          themeId={watched.themeId}
          patternId={watched.patternId}
          className="rounded-3xl p-5 shadow-md transition-colors"
        >
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{
              backgroundColor: activeTheme.accent,
              color: activeTheme.accentFg,
            }}
          >
            You&apos;re invited
          </span>
          <h2 className="mt-3 text-xl font-bold leading-snug">
            {watched.name?.trim() || "Cousins' One Dish Daawat"}
          </h2>
          <div className="mt-2 space-y-1 text-xs" style={{ color: activeTheme.mutedFg }}>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>
                {watched.startsAt
                  ? new Date(watched.startsAt).toLocaleString([], {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Pick date & time"}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>{watched.venue?.trim() || "Venue (shown after approval)"}</span>
            </p>
          </div>
          {watched.note?.trim() ? (
            <p
              className="mt-3 rounded-xl px-3 py-2 text-xs"
              style={{
                backgroundColor: activeTheme.surface,
                color: activeTheme.surfaceFg,
              }}
            >
              {watched.note}
            </p>
          ) : null}
        </ThemeSurface>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Party name
          </label>
          <input
            type="text"
            placeholder="Cousins' One Dish Party"
            {...register("name")}
            className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
          />
          {errors.name ? (
            <p className="mt-1 text-xs text-rose-700">{errors.name.message}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Date and time
          </label>
          <input
            type="datetime-local"
            {...register("startsAt")}
            className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
          />
          {errors.startsAt ? (
            <p className="mt-1 text-xs text-rose-700">{errors.startsAt.message}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Venue address
          </label>
          <input
            type="text"
            placeholder="House 14, Street 6..."
            {...register("venue")}
            className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
          />
          <p className="mt-1 text-xs text-emerald-900/65">
            Hidden on the invite link until you approve a guest.
          </p>
          {errors.venue ? (
            <p className="mt-1 text-xs text-rose-700">{errors.venue.message}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Short note (optional)
          </label>
          <textarea
            rows={2}
            placeholder="Bring one homemade dish & come hungry!"
            {...register("note")}
            className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3.5 py-2.5 text-sm text-emerald-950 outline-none focus:border-emerald-900"
          />
          {errors.note ? (
            <p className="mt-1 text-xs text-rose-700">{errors.note.message}</p>
          ) : null}
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Theme
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {THEME_IDS.map((id) => {
              const t = THEMES[id];
              const selected = watched.themeId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setValue("themeId", id)}
                  className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? "border-emerald-900 ring-2 ring-emerald-900/20"
                      : "border-emerald-900/15 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: t.bg }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: t.accent }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-emerald-950">
                    {t.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-950">
            Pattern
          </label>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {PATTERN_IDS.map((id) => {
              const p = PATTERNS[id];
              const selected = watched.patternId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setValue("patternId", id)}
                  className={`cursor-pointer rounded-xl border px-2 py-2 text-center text-xs font-medium transition ${
                    selected
                      ? "border-emerald-900 bg-emerald-900 text-amber-50"
                      : "border-emerald-900/15 bg-white text-emerald-950"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        {serverError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            {serverError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full cursor-pointer rounded-2xl bg-emerald-900 px-5 py-3.5 text-sm font-semibold text-amber-50 shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {isSubmitting ? "Creating party..." : "Create party"}
        </button>
      </form>
    </div>
  );
}
