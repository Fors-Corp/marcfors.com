import {
  EMBEDDING_MODEL_ID,
  MAX_DISTANCE,
  TOP_K,
} from "./constants";
import { getSql } from "./db";
import { embedText, vectorLiteral } from "./embed";
import { expandQuestion } from "./expand";
import {
  CV_SOURCE_PATH,
  ILIKE_ACCENT_FROM,
  ILIKE_ACCENT_TO,
  containsToken,
  contextCoversQuestion,
  foldAccents,
  ilikePattern,
  namedSourcePaths,
  prefersCvSource,
  rankLexicalHits,
  significantTokens,
  withoutSubject,
  type LexicalHit,
} from "./lexical";
import { fuseHybridCandidates, preferCvChunks, rankChunksByQuestion } from "./rank";
import type { ChunkRow } from "./types";

export { preferCvChunks } from "./rank";

/** Enough of one source to rank a later chunk, not only the opening of the file. */
const SOURCE_CHUNK_LIMIT = 48;
/** Chunks of a page the question names that always reach the model. */
const PINNED_CHUNKS = 3;
/** Candidate pool for lexical ranking. Path order must not truncate the match. */
const LEXICAL_CANDIDATE_LIMIT = 256;
/** A cold start downloads the embedding model. Past this, answer from lexical. */
const VECTOR_TIMEOUT_MS = 12_000;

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

export async function lexicalFallback(
  question: string,
  query: string = expandQuestion(question),
): Promise<ChunkRow[]> {
  const sql = getSql();
  const phrase = question.trim().replace(/[?!.]+$/g, "").trim();
  const tokens = significantTokens(query);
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

  if (tokens.length > 0) {
    // One round trip for every token. LIKE's default escape is the backslash
    // that ilikePattern writes, and ANY() takes no ESCAPE clause.
    const patterns = tokens.map(ilikePattern);
    const rows = await sql`
      SELECT content, source_path, chunk_index
      FROM rag_chunks
      WHERE embedding_model = ${EMBEDDING_MODEL_ID}
        AND (
          translate(lower(content), ${ILIKE_ACCENT_FROM}, ${ILIKE_ACCENT_TO})
            ILIKE ANY(${patterns})
          OR translate(lower(source_path), ${ILIKE_ACCENT_FROM}, ${ILIKE_ACCENT_TO})
            ILIKE ANY(${patterns})
        )
      ORDER BY source_path, chunk_index
      LIMIT ${LEXICAL_CANDIDATE_LIMIT}
    `;
    pushRows(matched, rows);
  }

  return rankLexicalHits(matched, tokens, TOP_K, significantTokens(withoutSubject(question))).map((hit) => ({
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

async function vectorCandidatesInTime(query: string, limit: number): Promise<ChunkRow[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      vectorCandidates(query, limit),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("embedding timed out")), VECTOR_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function retrieve(question: string): Promise<ChunkRow[]> {
  const query = expandQuestion(question);
  const named = namedSourcePaths(question);
  if (named.length > 0) {
    const byName = await retrieveBySourcePaths(named);
    if (byName.length > 0) return rankChunksByQuestion(byName, query, TOP_K);
  }

  if (prefersCvSource(question)) {
    const cvRows = await retrieveBySourcePaths([CV_SOURCE_PATH]);
    if (cvRows.length > 0) {
      const rankedCv = rankChunksByQuestion(cvRows, query, cvRows.length);
      // Still blend in-gate vector context so a project ask that says "CV" keeps range.
      try {
        const vector = await vectorCandidatesInTime(query, TOP_K);
        return fuseHybridCandidates(vector, rankedCv, TOP_K, MAX_DISTANCE);
      } catch {
        return rankedCv.slice(0, TOP_K);
      }
    }
  }

  const topic = withoutSubject(question);
  const candidateK = Math.max(2 * TOP_K, 8);
  let mapped: ChunkRow[];
  try {
    mapped = await vectorCandidatesInTime(query, candidateK);
  } catch (error) {
    // No embedding (model download, native binding, timeout): exact terms still
    // answer most portfolio questions. An empty index stays an error.
    const lexicalOnly = await lexicalFallback(question, query);
    if (lexicalOnly.length === 0) throw error;
    return lexicalOnly;
  }
  const gated = mapped.filter(
    (row) => Number.isFinite(row.distance) && row.distance <= MAX_DISTANCE,
  );
  const hard = preferCvChunks(gated).slice(0, TOP_K);

  const covered = hard.some((row) =>
    contextCoversQuestion(`${row.source_path}\n${row.content}`, topic),
  );
  if (hard.length > 0 && covered) return hard;

  const lexical = await lexicalFallback(question, query);
  if (lexical.length === 0) return hard;

  // Hybrid RRF with in-gate vector hits only. Over-gate neighbors stay out.
  const fused = fuseHybridCandidates(gated, lexical, TOP_K, MAX_DISTANCE);
  return pinNamedPages(lexical, fused, topic);
}

/**
 * "What is Kevin AI?" names the page work/kevin-ai.md. Broad pages that sit in
 * both lists would outvote it in the fusion, so its best chunks lead.
 */
function pinNamedPages(lexical: ChunkRow[], fused: ChunkRow[], topic: string): ChunkRow[] {
  const tokens = significantTokens(topic).map((token) => foldAccents(token.toLowerCase()));
  const named = lexical
    .filter((row) => tokens.some((token) => containsToken(row.source_path.toLowerCase(), token)))
    .slice(0, PINNED_CHUNKS);
  const key = (row: ChunkRow) => `${row.source_path}::${row.chunk_index}`;
  const pinned = new Set(named.map(key));
  return [...named, ...fused.filter((row) => !pinned.has(key(row)))].slice(0, TOP_K);
}
