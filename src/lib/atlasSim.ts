import type { AtlasEdge, AtlasRelation } from "@/data/wordAtlas";

/**
 * The Wordkeep Atlas force simulation, lifted out of `WordAtlas.tsx` so it can
 * be reasoned about and unit-tested on its own. Everything here is pure: no
 * DOM, no canvas, no time. Positions are normalised to the unit square (0…1);
 * the component scales them to pixels when it draws and hit-tests.
 */

export type SimPoint = { x: number; y: number; vx: number; vy: number };
export type Neighbor = { other: number; rel: AtlasRelation };

/**
 * Deterministic seed layout: nodes spaced evenly on a ring around the centre.
 * No randomness, so a settled layout is reproducible run to run.
 */
export function seedRing(count: number): SimPoint[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return { x: 0.5 + Math.cos(a) * 0.42, y: 0.5 + Math.sin(a) * 0.42, vx: 0, vy: 0 };
  });
}

// Balanced so the 56-word graph comes to rest inside the box. Repulsion used to
// be 8x stronger against a third of the pull: it never settled, and most words
// ended up piled on the walls and corners of the clamp box.
const REPULSION = 0.00015;
const CENTRE_PULL = 0.05;
/** Floor on squared distance, so two coincident nodes part instead of exploding. */
const MIN_DIST2 = 0.0004;
const SPRING: Record<AtlasRelation, number> = { syn: 0.03, ant: 0.0175, tr: 0.0175, rel: 0.0175 };

/** Undirected adjacency list — one bucket of `{ other, rel }` per node. */
export function buildAdjacency(count: number, edges: readonly AtlasEdge[]): Neighbor[][] {
  const adj: Neighbor[][] = Array.from({ length: count }, () => []);
  for (const [a, b, rel] of edges) {
    adj[a].push({ other: b, rel });
    adj[b].push({ other: a, rel });
  }
  return adj;
}

// Spring rest length per relation: translations sit furthest apart, synonyms
// closest. Antonyms and "related" land in between.
const REST: Record<AtlasRelation, number> = { tr: 0.26, syn: 0.12, rel: 0.2, ant: 0.17 };

export type StepOptions = {
  /** Node held by the pointer: its velocity is zeroed and it isn't integrated. */
  dragIdx?: number;
};

/**
 * Advance the simulation one tick, mutating `pts` in place: all-pairs repulsion
 * + a weak pull to centre, then per-edge springs, then a clamped position
 * update. Returns the total unclamped motion this tick, which the caller uses
 * to decide when the layout has come to rest.
 */
export function stepForces(
  pts: SimPoint[],
  edges: readonly AtlasEdge[],
  { dragIdx = -1 }: StepOptions = {},
): number {
  const N = pts.length;
  let moved = 0;

  for (let i = 0; i < N; i++) {
    const a = pts[i];
    let fx = 0;
    let fy = 0;
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const b = pts[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = Math.max(dx * dx + dy * dy, MIN_DIST2);
      const rep = REPULSION / d2;
      fx += dx * rep;
      fy += dy * rep;
    }
    fx += (0.5 - a.x) * CENTRE_PULL;
    fy += (0.5 - a.y) * CENTRE_PULL;
    a.vx = (a.vx + fx) * 0.82;
    a.vy = (a.vy + fy) * 0.82;
  }

  for (const [ai, bi, r] of edges) {
    const a = pts[ai];
    const b = pts[bi];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const k = ((d - REST[r]) / d) * SPRING[r];
    a.vx += dx * k;
    a.vy += dy * k;
    b.vx -= dx * k;
    b.vy -= dy * k;
  }

  for (let i = 0; i < N; i++) {
    const a = pts[i];
    if (i === dragIdx) {
      // Position is driven by the pointer directly; other nodes still feel it
      // through the loops above.
      a.vx = 0;
      a.vy = 0;
      continue;
    }
    // Extra headroom at the top: labels draw above their node, so a node
    // clamped too close to y=0 gets its own label clipped by the canvas edge.
    a.x = Math.min(0.97, Math.max(0.04, a.x + a.vx));
    a.y = Math.min(0.94, Math.max(0.13, a.y + a.vy));
    moved += Math.abs(a.vx) + Math.abs(a.vy);
  }

  if (dragIdx >= 0) moved = Math.max(moved, 1); // keep the sim awake while dragging
  return moved;
}

// Enough ticks for the shipped graph to come to rest (see REPULSION). A fixed
// count keeps the build-time layout and the canvas on the same positions.
export const IDLE_FRAME_BUDGET = 260;

/**
 * Run the sim to a settled-enough layout in one shot. Used for the
 * reduced-motion path, where the component skips the animation and draws the
 * result directly.
 */
export function settle(pts: SimPoint[], edges: readonly AtlasEdge[], ticks = IDLE_FRAME_BUDGET): void {
  for (let i = 0; i < ticks; i++) stepForces(pts, edges);
}

/**
 * Whether the animate loop should schedule another frame. A held drag always
 * continues (the pointer is actively driving a node); otherwise the loop gets
 * the same `IDLE_FRAME_BUDGET` ticks as the build-time layout and then goes idle.
 */
export function shouldAnimate(frame: number, dragging: boolean, budget = IDLE_FRAME_BUDGET): boolean {
  return dragging || frame < budget;
}

/** Top-to-bottom, then left-to-right. Stable when two nodes share a coordinate. */
export function atlasReadingOrder(pts: readonly { x: number; y: number }[]): number[] {
  return pts
    .map((_, index) => index)
    .sort((a, b) => pts[a].y - pts[b].y || pts[a].x - pts[b].x || a - b);
}

const ATLAS_KEY_STEP: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

/**
 * Keyboard selection for the atlas. Returns the next pinned index, -1 to clear,
 * or null when the key is not a graph key (so the caller can leave it alone).
 * Arrows walk `order` and wrap. A selection is reachable without dragging.
 */
export function nextAtlasFocus(order: readonly number[], current: number, key: string): number | null {
  if (order.length === 0) return null;
  if (key === "Escape") return current < 0 ? null : -1;
  if (key === "Home") return order[0] === current ? null : order[0];
  if (key === "End") {
    const last = order[order.length - 1];
    return last === current ? null : last;
  }
  const delta = ATLAS_KEY_STEP[key];
  if (!delta) return null;
  const pos = order.indexOf(current);
  if (pos < 0) return delta > 0 ? order[0] : order[order.length - 1];
  return order[(pos + delta + order.length) % order.length];
}

/**
 * Index of the node whose pixel position is within `hit` px of (`mx`, `my`) in
 * a `W`×`H` canvas, or -1. The radius is generous by default — a fingertip,
 * not just a cursor.
 */
export function nodeAt(
  mx: number,
  my: number,
  pts: readonly SimPoint[],
  W: number,
  H: number,
  hit = 20,
): number {
  let bd = hit * hit;
  let best = -1;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i].x * W - mx;
    const dy = pts[i].y * H - my;
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/**
 * Indices of the best-connected nodes — the only ones labelled on a narrow
 * (compact) stage, so hubs stay named and leaves stay dots. Ties break by index.
 */
export function atlasHubs(adj: readonly (readonly Neighbor[])[]): Set<number> {
  const order = adj
    .map((n, i) => ({ d: n.length, i }))
    .sort((a, b) => b.d - a.d || a.i - b.i)
    .map((row) => row.i);
  return new Set(order.slice(0, Math.min(14, Math.ceil(adj.length * 0.28))));
}
