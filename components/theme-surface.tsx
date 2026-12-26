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

  return (
    <div
      className={className}
      style={{
        backgroundColor: theme.bg,
        color: theme.fg,
        backgroundImage: patternBg,
        backgroundRepeat: "repeat",
      }}
    >
      {children}
    </div>
  );
}
