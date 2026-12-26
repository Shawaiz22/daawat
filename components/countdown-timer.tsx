"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  targetIso: string;
  accentBg?: string;
  accentFg?: string;
  surfaceBg?: string;
  surfaceFg?: string;
  variant?: "tiles" | "pill";
}

function getParts(targetMs: number, nowMs: number) {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      isLive: nowMs - targetMs < 6 * 60 * 60 * 1000,
      isPast: nowMs - targetMs >= 6 * 60 * 60 * 1000,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isLive: false, isPast: false, days, hours, minutes, seconds };
}

export function CountdownTimer({
  targetIso,
  accentBg = "#d4a64a",
  accentFg = "#10261d",
  surfaceBg = "rgba(255,255,255,0.14)",
  surfaceFg = "#ffffff",
  variant = "tiles",
}: CountdownTimerProps) {
  const targetMs = Date.parse(targetIso);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const initial = setTimeout(update, 0);
    const timer = setInterval(update, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  if (Number.isNaN(targetMs) || nowMs === null) {
    if (variant === "pill") {
      return (
        <span className="inline-block h-5 w-20 animate-pulse rounded-full bg-emerald-900/10" />
      );
    }
    return (
      <div className="grid grid-cols-4 gap-2">
        {["Days", "Hrs", "Min", "Sec"].map((label) => (
          <div
            key={label}
            className="rounded-2xl px-2 py-2.5 text-center"
            style={{ backgroundColor: surfaceBg, color: surfaceFg }}
          >
            <div className="text-lg font-bold tabular-nums">--</div>
            <div className="text-[10px] uppercase tracking-wider opacity-75">
              {label}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const parts = getParts(targetMs, nowMs);

  if (parts.isLive) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold"
        style={{ backgroundColor: accentBg, color: accentFg }}
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
        Happening now
      </div>
    );
  }

  if (parts.isPast) {
    return (
      <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1 text-xs font-medium">
        Completed
      </span>
    );
  }

  if (variant === "pill") {
    const label =
      parts.days > 0
        ? `In ${parts.days}d ${parts.hours}h`
        : parts.hours > 0
        ? `In ${parts.hours}h ${parts.minutes}m`
        : `In ${parts.minutes}m ${parts.seconds}s`;
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950 tabular-nums">
        {label}
      </span>
    );
  }

  const tiles = [
    { label: "Days", value: String(parts.days) },
    { label: "Hrs", value: String(parts.hours).padStart(2, "0") },
    { label: "Min", value: String(parts.minutes).padStart(2, "0") },
    { label: "Sec", value: String(parts.seconds).padStart(2, "0") },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="rounded-2xl px-2 py-2.5 text-center backdrop-blur-xs"
          style={{ backgroundColor: surfaceBg, color: surfaceFg }}
        >
          <div className="text-xl font-extrabold leading-none tabular-nums">
            {t.value}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider opacity-80">
            {t.label}
          </div>
        </div>
      ))}
    </div>
  );
}
