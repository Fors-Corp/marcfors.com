import type { ReactNode } from "react";
import type { Locale } from "@/lib/locale";
import {
  ATLAS_COPY,
  WORDKEEP_GRAPH_URL,
  WORDKEEP_URL,
  type AtlasRelation,
} from "@/data/wordAtlas";

export const ATLAS_RELATIONS: AtlasRelation[] = ["syn", "ant", "tr", "rel"];
export const ATLAS_LANGS: Array<{ code: string; count: number }> = [
  { code: "EN", count: 30 },
  { code: "ES", count: 9 },
  { code: "FR", count: 9 },
  { code: "DE", count: 8 },
];

/**
 * The atlas figure around the stage: legend, census and the Wordkeep links.
 * No hooks and no client code, so the server-rendered snapshot and the live
 * canvas share one markup and the swap between them does not shift layout.
 */
export function AtlasFrame({
  locale,
  variant = "embed",
  stage,
  overlay,
  helpId,
}: {
  locale: Locale;
  variant?: "embed" | "hero";
  /** The `.atlas-stage` element: the static snapshot or the live canvas. */
  stage: ReactNode;
  overlay?: ReactNode;
  /** Id for the keyboard hint, so the canvas can point `aria-describedby` at it. */
  helpId?: string;
}) {
  const t = ATLAS_COPY[locale];
  const isHero = variant === "hero";
  return (
    <figure className={isHero ? "atlas atlas--hero" : "atlas"}>
      <div className="atlas-plot">
        {stage}
        {overlay}
      </div>
      <figcaption className="atlas-legend">
        <span className="atlas-count">{t.hint}</span>
        <span id={helpId} className="atlas-keys-hint">
          {t.keys}
        </span>
        <span className="atlas-keys">
          {ATLAS_RELATIONS.map((r) => (
            <span className="atlas-key" key={r} data-rel={r}>
              <i aria-hidden="true" />
              {t.rel[r]}
            </span>
          ))}
          {ATLAS_LANGS.map((l) => (
            <span className="atlas-key atlas-lang" key={l.code}>
              {l.code}
              <em>{l.count}</em>
            </span>
          ))}
        </span>
      </figcaption>
      {!isHero ? (
        <div className="links atlas-links">
          <a href={WORDKEEP_GRAPH_URL} target="_blank" rel="noopener noreferrer">
            {t.open}
          </a>
          <a href={WORDKEEP_URL} target="_blank" rel="noopener noreferrer">
            {t.visit}
          </a>
        </div>
      ) : null}
    </figure>
  );
}
