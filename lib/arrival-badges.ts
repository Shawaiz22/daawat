export interface ArrivalBadge {
  id: string;
  emoji: string;
  label: string;
  blurb: string;
  tone: "gold" | "emerald" | "amber" | "purple";
}

export interface ArrivalInfo {
  order: number | null;
  timeLabel: string | null;
  deltaLabel: string | null;
  badge: ArrivalBadge | null;
}

function formatDelta(diffMinutes: number): string {
  const abs = Math.abs(Math.round(diffMinutes));
  if (abs < 1) return "Right on the dot";
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  const span = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return diffMinutes <= 0 ? `${span} early` : `${span} late`;
}

/**
 * Computes arrival order, timing delta, and fun party badges for a list of members.
 */
export function computeArrivalMap<
  T extends { id: string; role: string; checkedInAt: string | null },
>(members: T[], partyStartsAtIso: string): Map<string, ArrivalInfo> {
  const startMs = Date.parse(partyStartsAtIso);
  const arrived = members
    .filter((m) => Boolean(m.checkedInAt))
    .sort(
      (a, b) =>
        Date.parse(a.checkedInAt as string) -
        Date.parse(b.checkedInAt as string)
    );

  const arrivedGuests = arrived.filter((m) => m.role !== "host");
  const firstGuestId = arrivedGuests[0]?.id ?? null;
  const lastGuestId =
    arrivedGuests.length >= 3
      ? arrivedGuests[arrivedGuests.length - 1]?.id ?? null
      : null;

  const map = new Map<string, ArrivalInfo>();

  for (const m of members) {
    if (!m.checkedInAt) {
      map.set(m.id, {
        order: null,
        timeLabel: null,
        deltaLabel: null,
        badge: null,
      });
      continue;
    }

    const checkMs = Date.parse(m.checkedInAt);
    const order = arrived.findIndex((x) => x.id === m.id) + 1;
    const diffMinutes = Number.isNaN(startMs) ? 0 : (checkMs - startMs) / 60000;
    const deltaLabel = Number.isNaN(startMs) ? null : formatDelta(diffMinutes);

    let badge: ArrivalBadge;
    if (m.id === firstGuestId) {
      badge = {
        id: "first-in",
        emoji: "🥇",
        label: "First In",
        blurb: "First guest through the door!",
        tone: "gold",
      };
    } else if (m.id === lastGuestId && diffMinutes > 20) {
      badge = {
        id: "grand-finale",
        emoji: "👑",
        label: "Grand Entrance",
        blurb: "Saved the best entrance for last!",
        tone: "purple",
      };
    } else if (diffMinutes <= 10) {
      badge = {
        id: "early-bird",
        emoji: "🌅",
        label: "Early Bird",
        blurb: "Arrived ahead of the crowd.",
        tone: "emerald",
      };
    } else if (diffMinutes <= 30) {
      badge = {
        id: "on-time",
        emoji: "⏱️",
        label: "On Time",
        blurb: "Right in the sweet spot.",
        tone: "emerald",
      };
    } else {
      badge = {
        id: "fashionably-late",
        emoji: "✨",
        label: "Fashionably Late",
        blurb: "Arrived on party standard time.",
        tone: "amber",
      };
    }

    map.set(m.id, {
      order,
      timeLabel: m.checkedInAt,
      deltaLabel,
      badge,
    });
  }

  return map;
}
