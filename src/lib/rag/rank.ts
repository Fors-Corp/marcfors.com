import { rankLexicalHits, reciprocalRankFusion, significantTokens } from "./lexical";
import type { ChunkRow } from "./types";

/** CV chunks this close to the nearest hit are authoritative for bio facts. */
const CV_CLOSE = 0.08;

/**
 * Prefer CV chunks that sit within 0.08 of the nearest hit, then sort by
 * distance. Pairwise closeness is not a sort key: a far CV chunk must not
 * leapfrog a closer page just because it is near that page.
 */
export function preferCvChunks(rows: ChunkRow[]): ChunkRow[] {
  if (rows.length < 2) return [...rows];
  let best = Infinity;
  for (const row of rows) {
    if (Number.isFinite(row.distance) && row.distance < best) best = row.distance;
  }
  const closeCv = (row: ChunkRow) =>
    row.source_path.startsWith("cv/") &&
    Number.isFinite(row.distance) &&
    row.distance - best < CV_CLOSE;
  return [...rows].sort((a, b) => {
    const boost = (closeCv(a) ? 0 : 1) - (closeCv(b) ? 0 : 1);
    if (boost !== 0) return boost;
    return a.distance - b.distance || a.chunk_index - b.chunk_index;
  });
}

/** Rank chunks from one source by the question, keeping the original distance. */
export function rankChunksByQuestion(
  rows: ChunkRow[],
  question: string,
  limit: number,
): ChunkRow[] {
  if (rows.length === 0) return [];
  const ranked = rankLexicalHits(
    rows.map((row) => ({
      content: row.content,
      source_path: row.source_path,
      chunk_index: row.chunk_index,
    })),
    significantTokens(question),
    limit,
  );
  const byKey = new Map(rows.map((row) => [`${row.source_path}::${row.chunk_index}`, row]));
  return ranked.map((hit) => {
    const original = byKey.get(`${hit.source_path}::${hit.chunk_index}`);
    return {
      content: hit.content,
      source_path: hit.source_path,
      chunk_index: hit.chunk_index,
      distance: original?.distance ?? 0,
    };
  });
}

/**
 * Fuse in-gate vector hits with lexical hits. Vector rows outside `maxDistance`
 * stay out so a missed distance gate cannot crowd out an exact term match.
 * On an RRF tie the lexical list wins, because those rows carry token hits.
 */
export function fuseHybridCandidates(
  vectorRows: ChunkRow[],
  lexicalRows: ChunkRow[],
  limit: number,
  maxDistance: number,
): ChunkRow[] {
  const gated = preferCvChunks(
    vectorRows.filter((row) => Number.isFinite(row.distance) && row.distance <= maxDistance),
  );
  if (lexicalRows.length === 0) return gated.slice(0, limit);
  if (gated.length === 0) return lexicalRows.slice(0, limit);
  return reciprocalRankFusion(
    [
      gated.map((row) => ({
        key: `${row.source_path}::${row.chunk_index}`,
        row: { ...row, tokenHits: 0 },
      })),
      lexicalRows.map((row, index) => ({
        key: `${row.source_path}::${row.chunk_index}`,
        row: { ...row, tokenHits: lexicalRows.length - index },
      })),
    ],
    limit,
  );
}
