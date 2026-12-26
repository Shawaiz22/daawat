export const THEME_IDS = ["mehfil", "winter-bonfire", "retro-poster"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const PATTERN_IDS = ["jaali", "stars", "confetti", "none"] as const;
export type PatternId = (typeof PATTERN_IDS)[number];

export interface PartyTheme {
  id: ThemeId;
  name: string;
  mood: string;
  /** Primary hero/background color */
  bg: string;
  /** Subtle radial glow overlay for depth */
  glow: string;
  /** Text color on top of `bg` */
  fg: string;
  /** Muted text color on top of `bg` */
  mutedFg: string;
  /** Accent / button / highlight color */
  accent: string;
  /** Text color on top of `accent` */
  accentFg: string;
  /** Light card surface color for readable content */
  surface: string;
  /** Text color on top of `surface` */
  surfaceFg: string;
  /** Border color */
  border: string;
  /** Subtle pattern stroke/fill color */
  patternColor: string;
}

export const THEMES: Record<ThemeId, PartyTheme> = {
  mehfil: {
    id: "mehfil",
    name: "Mehfil",
    mood: "Deep green, gold & cream",
    bg: "#0f3d2e",
    glow: "radial-gradient(circle at 85% 15%, rgba(212, 166, 74, 0.28), transparent 55%)",
    fg: "#fbf6eb",
    mutedFg: "#d9e3dc",
    accent: "#d4a64a",
    accentFg: "#10261d",
    surface: "#fbf6eb",
    surfaceFg: "#10261d",
    border: "rgba(212, 166, 74, 0.35)",
    patternColor: "rgba(212, 166, 74, 0.16)",
  },
  "winter-bonfire": {
    id: "winter-bonfire",
    name: "Winter Bonfire",
    mood: "Navy, orange & warm white",
    bg: "#132238",
    glow: "radial-gradient(circle at 85% 15%, rgba(234, 106, 43, 0.30), transparent 55%)",
    fg: "#faf6f0",
    mutedFg: "#cfd8e3",
    accent: "#ea6a2b",
    accentFg: "#ffffff",
    surface: "#faf6f0",
    surfaceFg: "#132238",
    border: "rgba(234, 106, 43, 0.35)",
    patternColor: "rgba(234, 106, 43, 0.16)",
  },
  "retro-poster": {
    id: "retro-poster",
    name: "Retro Poster",
    mood: "Mustard, red & off-white",
    bg: "#d99b26",
    glow: "radial-gradient(circle at 85% 15%, rgba(250, 245, 232, 0.32), transparent 55%)",
    fg: "#231b15",
    mutedFg: "#4a3828",
    accent: "#b8332a",
    accentFg: "#faf5e8",
    surface: "#faf5e8",
    surfaceFg: "#231b15",
    border: "rgba(184, 51, 42, 0.35)",
    patternColor: "rgba(184, 51, 42, 0.13)",
  },
};

export const PATTERNS: Record<
  PatternId,
  { id: PatternId; name: string; description: string }
> = {
  jaali: { id: "jaali", name: "Jaali", description: "Geometric lattice" },
  stars: { id: "stars", name: "Stars", description: "Evening sky" },
  confetti: { id: "confetti", name: "Confetti", description: "Festive scatter" },
  none: { id: "none", name: "None", description: "Clean solid" },
};

export function getTheme(themeId?: string): PartyTheme {
  if (themeId && themeId in THEMES) {
    return THEMES[themeId as ThemeId];
  }
  return THEMES.mehfil;
}

/**
 * Returns an inline CSS background-image SVG data URI for the chosen pattern.
 */
export function getPatternBackground(
  patternId: string | undefined,
  color: string
): string | undefined {
  const encoded = encodeURIComponent(color);

  switch (patternId) {
    case "jaali":
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cpath d='M20 0L40 20L20 40L0 20Z' fill='none' stroke='${encoded}' stroke-width='1.2'/%3E%3Ccircle cx='20' cy='20' r='4' fill='none' stroke='${encoded}' stroke-width='1.2'/%3E%3C/svg%3E")`;
    case "stars":
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Cpath d='M12 6L13.5 10.5L18 12L13.5 13.5L12 18L10.5 13.5L6 12L10.5 10.5Z' fill='${encoded}'/%3E%3Ccircle cx='36' cy='32' r='1.8' fill='${encoded}'/%3E%3Ccircle cx='34' cy='10' r='1.2' fill='${encoded}'/%3E%3C/svg%3E")`;
    case "confetti":
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 44 44'%3E%3Crect x='8' y='8' width='5' height='2.5' rx='1' transform='rotate(25 8 8)' fill='${encoded}'/%3E%3Ccircle cx='30' cy='14' r='2' fill='${encoded}'/%3E%3Crect x='22' y='30' width='5' height='2.5' rx='1' transform='rotate(-30 22 30)' fill='${encoded}'/%3E%3Ccircle cx='10' cy='34' r='1.6' fill='${encoded}'/%3E%3C/svg%3E")`;
    default:
      return undefined;
  }
}
