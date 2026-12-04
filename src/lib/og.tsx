import { ImageResponse } from "next/og";
import { copy } from "@/data/copy";
import type { Locale } from "@/lib/locale";
import { SITE_NAME } from "@/lib/site";
import { THEME_PALETTES } from "@/lib/themePalettes";

// The default (dark) Semantic Atlas palette — the share card matches the site.
const atlas = THEME_PALETTES.dark;

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

export function openGraphImage(locale: Locale) {
  const t = copy[locale];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: `linear-gradient(180deg, ${atlas.bg2} 0%, ${atlas.bg} 55%)`,
          color: atlas.fg,
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            color: atlas.accent,
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: `2px solid ${atlas.accent}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 12, background: atlas.signal }} />
          </div>
          <div style={{ display: "flex" }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 80, lineHeight: 1, letterSpacing: -2 }}>{SITE_NAME}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 32, lineHeight: 1.2, color: atlas.fgDim }}>
            {t.roles.map((line) => (
              <div key={line} style={{ display: "flex" }}>{line}</div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: atlas.signal,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            {`${t.kicker} · ${t.seeking}`}
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
