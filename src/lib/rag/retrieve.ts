import {
  EMBEDDING_MODEL_ID,
  MAX_DISTANCE,
  TOP_K,
} from "./constants";
import { getSql } from "./db";
import { embedText, vectorLiteral } from "./embed";
import {
  CV_SOURCE_PATH,
  ILIKE_ACCENT_FROM,
  ILIKE_ACCENT_TO,
  contextCoversQuestion,
  ilikePattern,
  namedSourcePaths,
  prefersCvSource,
  rankLexicalHits,
  significantTokens,
  type LexicalHit,
} from "./lexical";
import { fuseHybridCandidates, preferCvChunks, rankChunksByQuestion } from "./rank";
import type { ChunkRow } from "./types";

export { preferCvChunks } from "./rank";

/** Enough of one source to rank a later chunk, not only the opening of the file. */
const SOURCE_CHUNK_LIMIT = 48;
/** Candidate pool for lexical ranking. Path order must not truncate the match. */
const LEXICAL_CANDIDATE_LIMIT = 32;

function toChunkRow(row: Record<string, unknown>, distance = 0): ChunkRow {
  return {
    content: String(row.content),
    source_path: String(row.source_path),
    chunk_index: Number(row.chunk_index),
    distance: Number.isFinite(Number(row.distance)) ? Number(row.distance) : distance,
  };
}

export async function retrieveBySourcePaths(
  sourcePaths: string[],
): Promise<ChunkRow[]> {
  if (sourcePaths.length === 0) return [];
  const sql = getSql();
  const rows = await sql`
    SELECT content, source_path, chunk_index
    FROM rag_chunks
    WHERE embedding_model = ${EMBEDDING_MODEL_ID}
      AND source_path = ANY(${sourcePaths})
    ORDER BY source_path, chunk_index
    LIMIT ${SOURCE_CHUNK_LIMIT}
  `;
  return rows.map((row) => toChunkRow(row, 0));
}

function pushRows(matched: LexicalHit[], rows: Record<string, unknown>[]) {
  for (const row of rows) {
    matched.push({
      content: String(row.content),
      source_path: String(row.source_path),
      chunk_index: Number(row.chunk_index),
      tokenHits: 0,
    });
  }
}

export async function lexicalFallback(question: string): Promise<ChunkRow[]> {
  const sql = getSql();
  const phrase = question.trim().replace(/[?!.]+$/g, "").trim();
  const tokens = significantTokens(question);
  const matched: LexicalHit[] = [];

  if (phrase.length >= 8) {
    const pattern = ilikePattern(phrase);
    const phraseRows = await sql`
      SELECT content, source_path, chunk_index
      FROM rag_chunks
      WHERE embedding_model = ${EMBEDDING_MODEL_ID}
        AND translate(lower(content), ${ILIKE_ACCENT_FROM}, ${ILIKE_ACCENT_TO})
          ILIKE ${pattern} ESCAPE '\\'
      ORDER BY source_path, chunk_index
      LIMIT ${LEXICAL_CANDIDATE_LIMIT}
    `;
    pushRows(matched, phraseRows);
  }

  for (const token of tokens) {
    const pattern = ilikePattern(token);
    const rows = await sql`
      SELECT content, source_path, chunk_index
      FROM rag_chunks
      WHERE embedding_model = ${EMBEDDING_MODEL_ID}
        AND (
          translate(lower(content), ${ILIKE_ACCENT_FROM}, ${ILIKE_ACCENT_TO})
            ILIKE ${pattern} ESCAPE '\\'
          OR translate(lower(source_path), ${ILIKE_ACCENT_FROM}, ${ILIKE_ACCENT_TO})
            ILIKE ${pattern} ESCAPE '\\'
        )
      ORDER BY source_path, chunk_index
      LIMIT ${LEXICAL_CANDIDATE_LIMIT}
    `;
    pushRows(matched, rows);
  }

  return rankLexicalHits(matched, tokens, TOP_K).map((hit) => ({
    content: hit.content,
    source_path: hit.source_path,
    chunk_index: hit.chunk_index,
    distance: 0,
  }));
}

async function vectorCandidates(question: string, limit: number): Promise<ChunkRow[]> {
  const sql = getSql();
  const embedding = await embedText(question);
  const vec = vectorLiteral(embedding);
  const rows = await sql`
    SELECT content, source_path, chunk_index,
      (embedding <=> ${vec}::vector) AS distance
    FROM rag_chunks
    WHERE embedding_model = ${EMBEDDING_MODEL_ID}
    ORDER BY embedding <=> ${vec}::vector
    LIMIT ${limit}
  `;
  if (rows.length === 0) {
    throw new Error("no index rows; run npm run rag:seed");
  }
  return rows.map((row) => toChunkRow(row));
}

export async function retrieve(question: string): Promise<ChunkRow[]> {
  const named = namedSourcePaths(question);
  if (named.length > 0) {
    const byName = await retrieveBySourcePaths(named);
    if (byName.length > 0) return rankChunksByQuestion(byName, question, TOP_K);
  }

  if (prefersCvSource(question)) {
    const cvRows = await retrieveBySourcePaths([CV_SOURCE_PATH]);
    if (cvRows.length > 0) {
      const rankedCv = rankChunksByQuestion(cvRows, question, cvRows.length);
      // Still blend in-gate vector context so a project ask that says "CV" keeps range.
      try {
        const vector = await vectorCandidates(question, TOP_K);
        return fuseHybridCandidates(vector, rankedCv, TOP_K, MAX_DISTANCE);
      } catch {
        return rankedCv.slice(0, TOP_K);
      }
    }
  }

  const candidateK = Math.max(2 * TOP_K, 8);
  const mapped = await vectorCandidates(question, candidateK);
  const gated = mapped.filter(
    (row) => Number.isFinite(row.distance) && row.distance <= MAX_DISTANCE,
  );
  const hard = preferCvChunks(gated).slice(0, TOP_K);

  const covered = hard.some((row) =>
    contextCoversQuestion(`${row.source_path}\n${row.content}`, question),
  );
  if (hard.length > 0 && covered) return hard;

  const lexical = await lexicalFallback(question);
  if (lexical.length === 0) return hard;

  // Hybrid RRF with in-gate vector hits only. Over-gate neighbors stay out.
  return fuseHybridCandidates(gated, lexical, TOP_K, MAX_DISTANCE);
}
