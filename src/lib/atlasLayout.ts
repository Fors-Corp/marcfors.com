import { WORD_ATLAS } from "@/data/wordAtlas";
import { seedRing, settle } from "@/lib/atlasSim";

/** A settled node position in the unit square. */
export type AtlasPoint = { x: number; y: number };

let cached: AtlasPoint[] | null = null;

/**
 * The settled Wordkeep Atlas layout. The sim is deterministic (ring seed, no
 * randomness), so this is the same layout the canvas used to compute on the
 * visitor's main thread after load. Pages call it at build time (SSG): the
 * server draws a static snapshot from it, and the canvas starts from these
 * positions instead of re-running `settle` (260 all-pairs ticks).
 *
 * Rounded to 4 decimals (≈0.04px on a 1000px stage) to keep the RSC payload
 * small; the snapshot and the canvas both use the rounded values, so the swap
 * from one to the other does not move a node.
 */
export function settledAtlasLayout(): AtlasPoint[] {
  if (cached) return cached;
  const pts = seedRing(WORD_ATLAS.nodes.length);
  settle(pts, WORD_ATLAS.edges);
  cached = pts.map((p) => ({ x: round4(p.x), y: round4(p.y) }));
  return cached;
}

function round4(n: number) {
  return Math.round(n * 1e4) / 1e4;
}
