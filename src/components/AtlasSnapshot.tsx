import type { Locale } from "@/lib/locale";
import { ATLAS_LANGS, ATLAS_RELATIONS } from "@/components/AtlasFrame";
import {
  ATLAS_COPY,
  WORD_ATLAS,
  WORDKEEP_GRAPH_URL,
  WORDKEEP_URL,
  type AtlasRelation,
} from "@/data/wordAtlas";
import { atlasHubs, buildAdjacency } from "@/lib/atlasSim";
import type { AtlasPoint } from "@/lib/atlasLayout";

/**
 * Server-rendered, script-free picture of the settled atlas, shown from the
 * first paint while the interactive canvas waits out load + idle. It draws the
 * same layout, colours, dashes and label rules as `WordAtlas`'s idle frame, so
 * the canvas replaces it without a visible jump.
 *
 * Edges are one path per relation in a stretched unit viewBox (non-scaling
 * strokes keep them 1px); dots and labels are percent-positioned `<i>`s so text
 * never distorts. Markup is kept terse on purpose: it ships twice, once as
 * HTML and once in the RSC payload, and it is one HTML string so hydration
 * touches a single element. A
 * container query on the stage mirrors the canvas's compact (< 560px) mapping.
 * The whole drawing is `aria-hidden`: it duplicates nothing a screen reader
 * needs, and the legend beside it is real text.
 */
export function AtlasSnapshot({
  locale,
  layout,
  variant = "embed",
}: {
  locale: Locale;
  layout: readonly AtlasPoint[];
  /** Matches `WordAtlas`'s variant so the canvas replaces it in place. */
  variant?: "embed" | "hero";
}) {
  // The whole figure is one static string under a `display: contents` host:
  // React hydrates a single element instead of walking the legend and every
  // dot, which keeps it out of the page's (mobile TBT-critical) hydration task.
  return (
    <div
      className="atlas-snapshot-host"
      dangerouslySetInnerHTML={{ __html: atlasSnapshotFigureHtml(locale, variant, layout) }}
    />
  );
}

/** Full snapshot figure: {@link atlasFigureHtml} around the aria-hidden drawing. */
export function atlasSnapshotFigureHtml(
  locale: Locale,
  variant: "embed" | "hero",
  layout: readonly AtlasPoint[],
): string {
  const hubs = atlasHubs(buildAdjacency(WORD_ATLAS.nodes.length, WORD_ATLAS.edges));
  const stage = `<div class="atlas-stage atlas-stage--snapshot" aria-hidden="true">${snapshotHtml(layout, hubs)}</div>`;
  return atlasFigureHtml(locale, variant, stage);
}

/**
 * {@link AtlasFrame}'s markup as a string (minus the canvas-only help id), so
 * the snapshot can ship without hydration. A test renders `AtlasFrame` and
 * asserts this matches it exactly, so the two cannot drift.
 */
export function atlasFigureHtml(locale: Locale, variant: "embed" | "hero", stageHtml: string): string {
  const t = ATLAS_COPY[locale];
  const isHero = variant === "hero";
  const keys =
    ATLAS_RELATIONS.map(
      (r) => `<span class="atlas-key" data-rel="${r}"><i aria-hidden="true"></i>${esc(t.rel[r])}</span>`,
    ).join("") +
    ATLAS_LANGS.map((l) => `<span class="atlas-key atlas-lang">${l.code}<em>${l.count}</em></span>`).join("");
  const links = isHero
    ? ""
    : `<div class="links atlas-links">` +
      `<a href="${esc(WORDKEEP_GRAPH_URL)}" target="_blank" rel="noopener noreferrer">${esc(t.open)}</a>` +
      `<a href="${esc(WORDKEEP_URL)}" target="_blank" rel="noopener noreferrer">${esc(t.visit)}</a>` +
      `</div>`;
  return (
    `<figure class="${isHero ? "atlas atlas--hero" : "atlas"}">` +
    `<div class="atlas-plot">${stageHtml}</div>` +
    `<figcaption class="atlas-legend">` +
    `<span class="atlas-count">${esc(t.hint)}</span>` +
    `<span class="atlas-keys-hint">${esc(t.keys)}</span>` +
    `<span class="atlas-keys">${keys}</span>` +
    `</figcaption>${links}</figure>`
  );
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Unit coordinate → percent, trimmed so float noise stays out of the HTML. */
function pct(n: number) {
  return Math.round(n * 1e4) / 100;
}

const RELATIONS: AtlasRelation[] = ["syn", "ant", "tr", "rel"];

/** Every edge of one relation as a single `M…L…` path in unit coordinates. */
function edgePath(rel: AtlasRelation, layout: readonly AtlasPoint[]) {
  return WORD_ATLAS.edges
    .filter(([, , r]) => r === rel)
    .map(([a, b]) => `M${layout[a].x} ${layout[a].y}L${layout[b].x} ${layout[b].y}`)
    .join("");
}

/** The drawing as markup: one SVG of edge paths, then one `<i>` per word. */
export function snapshotHtml(layout: readonly AtlasPoint[], hubs: ReadonlySet<number>): string {
  const paths = RELATIONS.map((rel) => `<path data-rel="${rel}" d="${edgePath(rel, layout)}"/>`).join("");
  const nodes = WORD_ATLAS.nodes
    .map(
      (node, i) =>
        `<i${hubs.has(i) ? ' class="hub"' : ""} data-label="${esc(node.label)}" style="--x:${pct(layout[i].x)}%;--y:${pct(layout[i].y)}%"></i>`,
    )
    .join("");
  return `<div class="atlas-snapshot"><svg viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false">${paths}</svg>${nodes}</div>`;
}
