/** Stopwords for lexical retrieve fallback (meta / conversational asks). */
const STOP = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "to",
  "in",
  "on",
  "at",
  "for",
  "from",
  "with",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "am",
  "do",
  "does",
  "did",
  "can",
  "could",
  "would",
  "should",
  "will",
  "my",
  "me",
  "you",
  "your",
  "our",
  "their",
  "this",
  "that",
  "these",
  "those",
  "what",
  "which",
  "who",
  "whom",
  "where",
  "when",
  "why",
  "how",
  "about",
  "into",
  "over",
  "under",
  "please",
  "just",
  "any",
  "all",
  "not",
  "no",
  "yes",
  // Romance / German fillers that show up in localized Ask questions
  "el",
  "la",
  "los",
  "las",
  "un",
  "una",
  "de",
  "del",
  "en",
  "es",
  "qué",
  "que",
  "cuál",
  "cual",
  "dónde",
  "donde",
  "como",
  "cómo",
  "por",
  "para",
  "con",
  "sin",
  "más",
  "mas",
  "hay",
  "tiene",
  "sobre",
  "seu",
  "sua",
  "um",
  "uma",
  "der",
  "die",
  "das",
  "und",
  "ist",
  "was",
  "wie",
  "wo",
  // Question words and articles in the other shipped languages
  "els", "les", "una", "uns", "unes", "amb", "per", "quin", "quina", "quins", "quines", "on", "qui", "com", "te",
  "cuales", "quien", "quienes", "ha", "su", "sus", "se", "puedo", "puc",
  "den", "dem", "des", "ein", "eine", "einen", "welche", "welcher", "welches", "wer", "wann", "warum", "hat", "er", "ich", "kann", "mit", "fur", "von", "im", "zu", "auf",
  "le", "du", "au", "aux", "et", "est", "sont", "ou", "quel", "quelle", "quels", "quelles", "quoi", "comment", "il", "son", "sa", "ses", "avec", "pour", "dans", "sur",
  "lo", "gli", "di", "da", "dove", "chi", "che", "cosa", "quale", "quali", "e", "ho", "suo", "sua", "posso",
  "os", "as", "do", "dos", "das", "no", "na", "onde", "quem", "qual", "quais", "tem", "dele", "ele", "com",
]);

/** Room for the question plus the English topic words that expandQuestion adds. */
const MAX_TOKENS = 20;

/** Stable CV citation path (must match scripts/rag/extractCv.ts). */
export const CV_SOURCE_PATH = "cv/marc-fors-cv.pdf";

/** Escape `%` / `_` so user text cannot widen ILIKE matches. */
export function escapeIlike(token: string): string {
  return token.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Fold accents for ES/CA lexical matching (NFD + strip combining marks). */
export function foldAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

/**
 * Latin letters whose NFD fold is a single ASCII character.
 * The lexical ILIKE `translate()` uses the same pair, in this order.
 */
const ACCENT_CHARS = "àáâãäåèéêëìíîïòóôõöùúûüýÿñç";

function accentTranslateMaps(): { from: string; to: string } {
  let from = "";
  let to = "";
  for (const ch of ACCENT_CHARS) {
    const folded = foldAccents(ch);
    if (folded.length === 1 && folded !== ch) {
      from += ch;
      to += folded;
    }
  }
  return { from, to };
}

const accentMaps = accentTranslateMaps();
export const ILIKE_ACCENT_FROM = accentMaps.from;
export const ILIKE_ACCENT_TO = accentMaps.to;

/** Accent-folded, wildcard-escaped needle for lexical ILIKE. */
export function ilikePattern(token: string): string {
  return `%${escapeIlike(foldAccents(token.toLowerCase()))}%`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whole-word match on already-folded text. `AI` does not match `email`. */
export function containsToken(haystackFolded: string, tokenFolded: string): boolean {
  if (!tokenFolded) return false;
  const re = new RegExp(
    `(?:^|[^\\p{L}\\p{N}])${escapeRegExp(tokenFolded)}(?:$|[^\\p{L}\\p{N}])`,
    "u",
  );
  return re.test(haystackFolded);
}

/**
 * Significant tokens for phrase-miss lexical fallback.
 * Keeps short all-letter tokens like "CV" (length 2) when not stopwords.
 * Uses Unicode letters so Spanish/Catalan questions tokenize.
 */
export function significantTokens(question: string): string[] {
  const raw = question.match(/[\p{L}\p{N}][\p{L}\p{N}._-]*/gu) || [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const token of raw) {
    const lower = foldAccents(token.toLowerCase());
    if (STOP.has(token.toLowerCase()) || STOP.has(lower)) continue;
    if (token.length < 2) continue;
    if (token.length === 2 && !/^[\p{L}]{2}$/u.test(token)) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(token);
    if (out.length >= MAX_TOKENS) break;
  }
  return out;
}

/** Every page names Marc, so his name says nothing about a question's topic. */
export function withoutSubject(question: string): string {
  return question.replace(/(^|[^\p{L}\p{N}])marc(?: fors)?(?:['’]s)?(?![\p{L}\p{N}])/giu, "$1");
}

/**
 * True when the retrieved text actually contains the question's content words.
 * One shared name ("Marc") is not enough; two content words must appear.
 * Accent-folded so "dónde" / "donde" still cover "Barcelona".
 */
export function contextCoversQuestion(blob: string, question: string): boolean {
  const tokens = significantTokens(question);
  if (tokens.length === 0) return blob.trim().length > 0;
  const haystack = foldAccents(blob.toLowerCase());
  const hits = tokens.filter((token) =>
    containsToken(haystack, foldAccents(token.toLowerCase())),
  );
  return hits.length >= Math.min(2, tokens.length);
}

/**
 * Filenames / paths named in the question (marc-fors-cv.pdf, cv/…).
 * When present, retrieve those sources first and skip the distance gate.
 */
export function namedSourcePaths(question: string): string[] {
  const lower = question.toLowerCase();
  const found = new Set<string>();
  if (
    lower.includes("marc-fors-cv.pdf") ||
    lower.includes("marc_fors_cv") ||
    /cv\/marc-fors-cv\.pdf/.test(lower)
  ) {
    found.add(CV_SOURCE_PATH);
  }
  for (const match of question.matchAll(
    /\b([\w./-]+\.(?:pdf|md|txt))\b/gi,
  )) {
    const name = match[1]!.replace(/\\/g, "/");
    if (/marc-fors-cv\.pdf/i.test(name) || /Marc_Fors_CV/i.test(name)) {
      found.add(CV_SOURCE_PATH);
    }
  }
  return [...found];
}

/**
 * True when the ask is about the CV / résumé / Lebenslauf rather than a case study.
 * `pdf` and `documento` are not enough: they also show up in project questions.
 * Unicode boundaries so a trailing accented letter (résumé) still counts as a word.
 */
const CV_ASK =
  /(?:^|[^\p{L}\p{N}])(?:cv|r[eé]sum[eé]|curriculum|vitae|curr[ií]culum|curr[ií]culo|lebenslauf)(?=$|[^\p{L}\p{N}])/iu;

export function prefersCvSource(question: string): boolean {
  return CV_ASK.test(question);
}

export type LexicalHit = {
  content: string;
  source_path: string;
  chunk_index: number;
  tokenHits?: number;
};

/** A word the visitor typed outweighs one that expandQuestion added. */
const ASKED_WEIGHT = 2;
/** A page named after a word the visitor typed is what they asked about. */
const ASKED_PATH_BOOST = 40;

/**
 * Rank lexical rows by token overlap; prefer CV path matches. A token counts
 * for more the fewer candidates it appears in, so "Kevin" outweighs "AI".
 */
export function rankLexicalHits(
  hits: LexicalHit[],
  tokens: string[],
  limit: number,
  /** The visitor's own words, when `tokens` also holds expansion terms. */
  asked: string[] = [],
): LexicalHit[] {
  const askedTokens = asked.map((t) => foldAccents(t.toLowerCase()));
  const foldedTokens = tokens.map((t) => foldAccents(t.toLowerCase()));
  const haystacks = new Map(
    hits.map((hit) => [
      `${hit.source_path}::${hit.chunk_index}`,
      foldAccents(`${hit.source_path}\n${hit.content}`.toLowerCase()),
    ]),
  );
  const weights = new Map(
    foldedTokens.map((token) => {
      const matches = [...haystacks.values()].filter((hay) => containsToken(hay, token)).length;
      const own = askedTokens.includes(token) ? ASKED_WEIGHT : 1;
      return [token, own * Math.log(1 + haystacks.size / Math.max(matches, 1))];
    }),
  );
  const scored = hits.map((hit) => {
    const hay = haystacks.get(`${hit.source_path}::${hit.chunk_index}`) ?? "";
    const matched = foldedTokens.filter((t) => containsToken(hay, t));
    const tokenHits = matched.length;
    const overlap = matched.reduce((sum, token) => sum + (weights.get(token) ?? 0), 0);
    const cvBoost = hit.source_path.startsWith("cv/") ? 2 : 0;
    const path = foldAccents(hit.source_path.toLowerCase());
    const pathBoost =
      (foldedTokens.some((t) => containsToken(path, t)) ? 1 : 0) +
      (askedTokens.some((t) => containsToken(path, t)) ? ASKED_PATH_BOOST : 0);
    return { hit: { ...hit, tokenHits }, score: overlap * 10 + cvBoost + pathBoost };
  });
  scored.sort((a, b) => b.score - a.score || a.hit.chunk_index - b.hit.chunk_index);
  const seen = new Set<string>();
  const out: LexicalHit[] = [];
  for (const row of scored) {
    const key = `${row.hit.source_path}::${row.hit.chunk_index}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row.hit);
    if (out.length >= limit) break;
  }
  return out;
}

/** Reciprocal rank fusion (k=60) over two ranked lists of chunk keys. */
export function reciprocalRankFusion(
  lists: Array<Array<{ key: string; row: LexicalHit & { distance?: number } }>>,
  limit: number,
  k = 60,
): Array<LexicalHit & { distance: number }> {
  const scores = new Map<string, { score: number; row: LexicalHit & { distance?: number } }>();
  for (const list of lists) {
    list.forEach((entry, index) => {
      const add = 1 / (k + index + 1);
      const prev = scores.get(entry.key);
      if (prev) {
        prev.score += add;
        const hits = entry.row.tokenHits ?? 0;
        if (hits > (prev.row.tokenHits ?? 0)) {
          prev.row = { ...prev.row, tokenHits: hits };
        }
      } else {
        scores.set(entry.key, { score: add, row: entry.row });
      }
    });
  }
  return [...scores.entries()]
    .sort((a, b) => {
      const byScore = b[1].score - a[1].score;
      if (byScore !== 0) return byScore;
      const byHits = (b[1].row.tokenHits ?? 0) - (a[1].row.tokenHits ?? 0);
      if (byHits !== 0) return byHits;
      const aDistance = Number.isFinite(a[1].row.distance) ? Number(a[1].row.distance) : 0;
      const bDistance = Number.isFinite(b[1].row.distance) ? Number(b[1].row.distance) : 0;
      return aDistance - bDistance;
    })
    .slice(0, limit)
    .map(([, value]) => ({
      content: value.row.content,
      source_path: value.row.source_path,
      chunk_index: value.row.chunk_index,
      distance: Number.isFinite(value.row.distance) ? Number(value.row.distance) : 0,
    }));
}
