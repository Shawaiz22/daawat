import type { ReactNode } from "react";
import { getPatternBackground, getTheme } from "@/lib/themes";

interface ThemeSurfaceProps {
  themeId?: string;
  patternId?: string;
  className?: string;
  children: ReactNode;
}

export function ThemeSurface({
  themeId,
  patternId,
  className = "",
  children,
}: ThemeSurfaceProps) {
  const theme = getTheme(themeId);
  const patternBg = getPatternBackground(patternId, theme.patternColor);
  const layers = [patternBg, theme.glow].filter(Boolean).join(", ");

  return (
    <div
      className={className}
      style={{
        backgroundColor: theme.bg,
        color: theme.fg,
        backgroundImage: layers || undefined,
        backgroundRepeat: patternBg ? "repeat, no-repeat" : "no-repeat",
      }}
    >
      {children}
    </div>
  );
}
