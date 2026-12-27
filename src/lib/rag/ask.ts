import { DEFAULT_LOCALE, type Locale } from "@/lib/locale";
import { readUtf8Json } from "@/lib/utf8Json";
import {
  ASK_INSTRUCTIONS,
  ASK_MAX_TOKENS,
  CHAT_MODEL,
  EMBEDDING_MODEL_ID,
  REFUSAL,
} from "./constants";
import { CV_SOURCE_PATH } from "./lexical";
import { repairUtf8Mojibake } from "./mojibake";
import { retrieve } from "./retrieve";
import type { AskResult, ChunkRow, Citation } from "./types";

const CACHE_CONTROL = { type: "ephemeral" as const };

/** Sonnet 5.6 always thinks (`between_tools` and `disabled` are a 400) and
 *  defaults to medium effort. Ask is latency-sensitive RAG chat, so it asks for
 *  the lowest effort and leaves `thinking` out. */
const ASK_OUTPUT_CONFIG = { effort: "low" as const };

/** Two attempts have to fit in the route's 60 s next to retrieval. */
const ATTEMPT_TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 400;
const MAX_RETRY_DELAY_MS = 3_000;
/** Chunks from the previous question, so "what stack does it use?" has a subject. */
const FOLLOW_UP_ROWS = 3;

/** Fixed names only. A request locale code is never interpolated into the prompt. */
const ANSWER_LANGUAGE: Record<Locale, string> = {
  en: "English",
  es: "Spanish (informal tú)",
  ca: "Catalan (informal tu)",
  it: "Italian (informal tu)",
  pt: "European Portuguese (informal tu)",
  de: "German (informal du)",
  fr: "French (formal vous)",
};

export function answerLanguageInstruction(locale: Locale = DEFAULT_LOCALE): string {
  const language = ANSWER_LANGUAGE[locale];
  return `Answer in ${language}. The language of the question does not change the reply language. Cite each corpus source path exactly as written in the context (English filenames). If the context does not support an answer, reply with exactly this English sentence and nothing else:\n${REFUSAL}`;
}

/** Characters that can extend a corpus path (`work/about.md`, `my-about.md`). */
const PATH_CHAR = /[\p{L}\p{N}_./\\-]/u;
const PATH_ALNUM = /[\p{L}\p{N}]/u;

/**
 * True when `sourcePath` appears as its own token.
 * `about.md` does not count inside `work/about.md`, `about.mdx`, or `my-about.md`.
 * A trailing sentence period still counts. Aligned with embedded-rag
 * `mentionsSourcePath` for file paths (this corpus has no `url:` or spaced names).
 */
function mentionsSourcePath(answer: string, sourcePath: string): boolean {
  if (!sourcePath) return false;
  let from = 0;
  while (from < answer.length) {
    const index = answer.indexOf(sourcePath, from);
    if (index < 0) return false;
    const before = index > 0 ? answer.charAt(index - 1) : "";
    const afterIndex = index + sourcePath.length;
    const after = afterIndex < answer.length ? answer.charAt(afterIndex) : "";
    const beforeContinues = before !== "" && PATH_CHAR.test(before);
    let afterContinues = after !== "" && PATH_CHAR.test(after);
    if (after === ".") {
      const next = answer.charAt(afterIndex + 1);
      afterContinues = next !== "" && PATH_ALNUM.test(next);
    }
    if (!beforeContinues && !afterContinues) return true;
    from = index + 1;
  }
  return false;
}

/** The CV is also cited by its bare file name, which AskAnswer links as well. */
function namesSource(answer: string, sourcePath: string): boolean {
  if (mentionsSourcePath(answer, sourcePath)) return true;
  return (
    sourcePath === CV_SOURCE_PATH &&
    mentionsSourcePath(answer, CV_SOURCE_PATH.slice(CV_SOURCE_PATH.lastIndexOf("/") + 1))
  );
}

/**
 * Fail-closed citations (aligned with Fors-Corp/embedded-rag askLoop):
 * only paths that appear in the answer — never fall back to every retrieved row.
 */
export function citationsForAnswer(answer: string, rows: ChunkRow[]): Citation[] {
  if (answer === REFUSAL) return [];
  const seen = new Set<string>();
  return rows
    .filter((row) => {
      // One citation per source, however many of its chunks were retrieved.
      if (seen.has(row.source_path) || !namesSource(answer, row.source_path)) return false;
      seen.add(row.source_path);
      return true;
    })
    .map((row) => ({
      source_path: row.source_path,
      chunk_index: row.chunk_index,
      distance: row.distance,
    }));
}

/**
 * An answer that names no retrieved source becomes the fixed abstain.
 * Empty citations are not attached to ungrounded prose.
 */
export function groundedAsk(
  answer: string,
  rows: ChunkRow[],
): { answer: string; citations: Citation[] } {
  const citations = citationsForAnswer(answer, rows);
  if (citations.length === 0) {
    return { answer: REFUSAL, citations: [] };
  }
  return { answer, citations };
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

function retryDelay(response: Response | null): number {
  const seconds = Number(response?.headers?.get("retry-after"));
  if (!Number.isFinite(seconds) || seconds <= 0) return RETRY_DELAY_MS;
  return Math.min(seconds * 1_000, MAX_RETRY_DELAY_MS);
}

/** Rate limits, overload and dropped connections get one more try. */
async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    const last = attempt >= MAX_ATTEMPTS;
    let response: Response | null = null;
    try {
      response = await fetch(url, { ...init, signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
      if (last || !isRetryableStatus(response.status)) return response;
    } catch (error) {
      if (last) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelay(response)));
  }
}

function earlierQuestions(previous: readonly string[]) {
  if (previous.length === 0) return [];
  const list = previous.map((question) => `- ${question}`).join("\n");
  return [{ type: "text" as const, text: `Earlier questions in this chat:\n${list}\n\nCurrent question:` }];
}

export async function askClaude(
  apiKey: string,
  question: string,
  context: string,
  locale: Locale = DEFAULT_LOCALE,
  previous: readonly string[] = [],
): Promise<string> {
  // The reply-language rule has to follow the English corpus and the question.
  // Placing it earlier let a Spanish question on the English page come back
  // in Spanish. The locale code itself stays out of the prompt.
  const language = answerLanguageInstruction(locale);
  const response = await fetchWithRetry("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json; charset=utf-8",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      max_tokens: ASK_MAX_TOKENS,
      output_config: ASK_OUTPUT_CONFIG,
      cache_control: CACHE_CONTROL,
      system: [
        {
          type: "text",
          text: ASK_INSTRUCTIONS,
          cache_control: CACHE_CONTROL,
        },
        {
          type: "text",
          text: `Context:\n${context}`,
        },
        {
          type: "text",
          text: language,
        },
      ],
      messages: [
        {
          role: "user",
          content: [
            ...earlierQuestions(previous),
            { type: "text", text: question },
            { type: "text", text: language },
          ],
        },
      ],
    }),
  });

  // Decode the Anthropic body as UTF-8 bytes explicitly. response.json() can
  // inherit a locale single-byte default in some hosts; that turns "está" into
  // ISO-8859-2 digraphs ("estĂĄ") before we ever touch the answer string.
  const payload = (await readUtf8Json(response)) as {
    content?: Array<{ type?: string; text?: string }>;
    stop_reason?: string;
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(payload.error?.message || `Anthropic HTTP ${response.status}`);
  }

  // A safety decline is a normal 200. The visitor gets the abstain, not an error.
  if (payload.stop_reason === "refusal") return REFUSAL;

  // max_tokens stop leaves a mid-sentence answer that still gets citations —
  // refuse rather than render a clipped reply under the citations rule.
  if (payload.stop_reason === "max_tokens") {
    throw new Error("chat model hit the output limit before finishing");
  }

  const text = (payload.content || [])
    .filter((block) => block.type === "text" && block.text)
    .map((block) => block.text)
    .join("")
    .trim();

  if (!text) {
    throw new Error("chat model returned no text");
  }
  // Safety net: if an upstream hop already mis-decoded UTF-8 as Latin-2 /
  // CP1250 / CP1252, restore accents before we JSON-encode the Ask response.
  return repairUtf8Mojibake(text);
}

async function retrieveForChat(
  question: string,
  previous: readonly string[],
): Promise<ChunkRow[]> {
  const last = previous.at(-1);
  if (!last) return retrieve(question);
  const [rows, earlier] = await Promise.all([
    retrieve(question),
    retrieve(last).catch((): ChunkRow[] => []),
  ]);
  const seen = new Set(rows.map((row) => `${row.source_path}::${row.chunk_index}`));
  const extra = earlier
    .slice(0, FOLLOW_UP_ROWS)
    .filter((row) => !seen.has(`${row.source_path}::${row.chunk_index}`));
  return [...rows, ...extra];
}

export async function runAsk(
  question: string,
  apiKey: string,
  locale: Locale = DEFAULT_LOCALE,
  previous: readonly string[] = [],
): Promise<AskResult> {
  const rows = await retrieveForChat(question, previous);
  // No retrieved rows, and a model reply that names none of them, both
  // become the exact English REFUSAL (groundedAsk).
  if (rows.length === 0) {
    return {
      answer: REFUSAL,
      citations: [],
      embedding_model: EMBEDDING_MODEL_ID,
      chat_model: CHAT_MODEL,
      run_id: null,
    };
  }
  const context = rows
    .map((row) => `[source_path: ${row.source_path}]\n${row.content}`)
    .join("\n\n");
  const answer = await askClaude(apiKey, question, context, locale, previous);
  const grounded = groundedAsk(answer, rows);
  return {
    answer: grounded.answer,
    citations: grounded.citations,
    embedding_model: EMBEDDING_MODEL_ID,
    chat_model: CHAT_MODEL,
    run_id: null,
  };
}
