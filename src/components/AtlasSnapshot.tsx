import type { Locale } from "@/lib/locale";
import { AtlasFrame } from "@/components/AtlasFrame";
import { WORD_ATLAS, type AtlasRelation } from "@/data/wordAtlas";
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
  const hubs = atlasHubs(buildAdjacency(WORD_ATLAS.nodes.length, WORD_ATLAS.edges));
  const stage = (
    <div
      className="atlas-stage atlas-stage--snapshot"
      aria-hidden="true"
      // One static string, not ~150 React elements: React hydrates this div as
      // a single node instead of walking (and diffing styles on) every dot.
      dangerouslySetInnerHTML={{ __html: snapshotHtml(layout, hubs) }}
    />
  );
  return <AtlasFrame locale={locale} variant={variant} stage={stage} />;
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
        `<i${hubs.has(i) ? ' class="hub"' : ""} data-label="${escapeAttr(node.label)}" style="--x:${pct(layout[i].x)}%;--y:${pct(layout[i].y)}%"></i>`,
    )
    .join("");
  return `<div class="atlas-snapshot"><svg viewBox="0 0 1 1" preserveAspectRatio="none" focusable="false">${paths}</svg>${nodes}</div>`;
}

function escapeAttr(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
