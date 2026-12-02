import type { CSSProperties } from "react";
import { THEME_PALETTES } from "@/lib/themePalettes";

/**
 * Inline styles for the two pages that render without `globals.css`: the
 * site-wide 404 and the root `global-error` boundary. Both replace the root
 * layout, so they cannot use CSS custom properties. The values come from the
 * default (dark) Semantic Atlas palette so these screens stay in the same
 * visual world as the rest of the site instead of carrying their own colours.
 */
const atlas = THEME_PALETTES.dark;

export const fallbackSurface = {
  body: {
    margin: 0,
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "1rem",
    background: atlas.bg,
    color: atlas.fg,
    fontFamily: "Georgia, 'Times New Roman', serif",
    textAlign: "center",
    padding: "2rem",
  },
  label: {
    letterSpacing: "0.3em",
    textTransform: "uppercase",
    color: atlas.accent,
    fontSize: "0.8rem",
  },
  heading: { fontSize: "1.6rem", fontWeight: 500, margin: 0 },
  lede: { color: atlas.fgDim, margin: 0 },
  action: {
    marginTop: "0.5rem",
    padding: "0.6rem 1.4rem",
    border: `1px solid ${atlas.accent}`,
    borderRadius: "999px",
    background: "transparent",
    color: atlas.fg,
    font: "inherit",
    textDecoration: "none",
    cursor: "pointer",
  },
} satisfies Record<string, CSSProperties>;
