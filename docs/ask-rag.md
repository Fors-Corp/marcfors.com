# Portfolio Ask (RAG)

Ask answers portfolio questions from a Neon pgvector index, then Claude, with citations or a fixed abstain. There is no public ingest API.

## Corpus

| Source | `source_path` | Role |
| --- | --- | --- |
| `corpus/**/*.md` | relative path (`about.md`, `work/wordkeep.md`, …) | Curated site prose; case-study depth |
| Site copy | `site.md` | Generated from `src/data/copy/en.ts` and `projects.ts` by `scripts/rag/siteDocs.ts`: homepage, facts, pages, themes, security |
| Published CV | `cv/marc-fors-cv.pdf` | Authoritative for bio, roles, languages, availability |

One CV file only. Seed prefers `docs/cv/Marc_Fors_CV_AI.docx` (mammoth), else `public/marc-fors-cv.pdf` / `docs/cv/Marc_Fors_CV_AI.pdf` (`pdf-parse` + `@napi-rs/canvas`). Phone lines are stripped before embed. Do **not** use `scripts/lib/pdf.mjs` for Ask text (privacy scan only).

When CV facts conflict with thinner homepage markdown, Ask instructions and retrieve prefer the CV.

## Rebuild the index

Every production deploy on Vercel syncs the index after `next build` (`postbuild` → `scripts/rag/sync-on-deploy.mjs`). It embeds chunks that are new, then deletes chunks that are gone, so a deploy with no content change embeds nothing and Ask never sees an empty table. A failed sync logs `ask index: sync FAILED`, keeps the previous index and does not fail the deploy. Previews skip it. By hand:

Needs `DATABASE_URL` or `POSTGRES_URL` (portfolio Neon only — never the Embedded RAG demo DB) and the same embedding model id as production.

```bash
npm run rag:extract-cv   # smoke-print CV text + chunk count (no DB)
npm run rag:seed         # same sync: add new chunks, remove stale ones
```

Chunking stays **800 / 120**, and every chunk after the first repeats its document title. Embedding stays `local/Xenova/all-MiniLM-L6-v2` (384-d) unless you intentionally switch models and full re-seed.

## Retrieval

The corpus and the embedding model are English. `expandQuestion` adds the corpus's English words for a topic ("¿Dónde vive Marc?" gains "based Barcelona Spain") before both channels run. If the embedding model cannot load within 12 s, the lexical channel answers alone. A page whose file name the question names (`work/kevin-ai.md`) leads the context. `TOP_K` is 8.

1. Named path (`marc-fors-cv.pdf` / `cv/…`) → fetch that source (later chunks included) and rank its chunks by the question. Skip the distance gate.
2. CV / résumé / Lebenslauf wording → prefer `cv/marc-fors-cv.pdf`, rank those chunks the same way, fuse with in-gate vector hits via RRF. A generic “pdf” or “documento” does not force the CV.
3. Vector candidates inside `MAX_DISTANCE` → boost a CV chunk only when it is within 0.08 of the nearest hit.
4. One chunk has to cover the question on its own. Short tokens match whole words (`AI` does not match `email`).
5. If uncovered → accent-folded lexical ILIKE (`dónde` and `donde` meet), ranked by token overlap, then RRF with the in-gate vector hits. Hits outside `MAX_DISTANCE` stay out.

## Citations and abstain

A citation is a retrieved `source_path` that appears in the answer as its own token. A trailing sentence period still counts. A shorter path does not count when it only sits inside a longer one (`about.md` inside `work/about.md`, `about.mdx`, or `my-about.md`), and a path the model invents that was not retrieved does not count.

If the answer names none of the retrieved paths, Ask replaces it with the fixed English sentence `The answer is not in the documents.` and returns no citations. The same sentence is returned when retrieve finds nothing. It stays English in every locale so the abstain check can match it exactly.

## Chat model budget

Ask defaults to `claude-sonnet-5-6`; a `CHAT_MODEL` variable in Vercel overrides it. That model always thinks (`between_tools` and `disabled` return a 400) and thinking counts toward `max_tokens`. Portfolio Ask leaves `thinking` out and sends `output_config.effort: "low"` and `ASK_MAX_TOKENS` (default 8192) so grounded answers finish; a `stop_reason: "max_tokens"` response is treated as an error rather than shown clipped above the citations rule.

## Reply language

The page locale travels with each `/api/ask` question. The model is told to answer in that language after the corpus context and again after the question, so the English corpus and a question written in another language stay in the page language. Source paths stay as written. The abstain sentence stays the English refusal so a missing answer still returns no citations.

## Follow-ups and failures

The chat sends up to two earlier questions (300 characters each) with a follow-up. The server retrieves for the last one too and shows both to the model. Nothing is stored. Rate limits, overload, 5xx and dropped connections get one retry; each attempt stops after 20 s. A `refusal` stop reason becomes the abstain. The browser shows the abstain in the page language.

## Encoding

JSON for Ask is always decoded as UTF-8 bytes (`arrayBuffer` + `TextDecoder("utf-8")`) on both the Anthropic hop and the browser `/api/ask` hop — never via locale-default text decoding. `/api/ask` also responds with `Content-Type: application/json; charset=utf-8`.

If an upstream hop already turned UTF-8 into ISO-8859-2 / Windows-1250 / Windows-1252 digraphs (`estĂĄ`, `estĂˇ`, `estÃ¡`), `repairUtf8Mojibake` round-trips the answer on the server before JSON and again in the chat before the reply is shown.

## Ops notes

- CV, corpus and homepage copy changes are indexed by the production deploy that ships them. Check the build log for `ask index` or `indexed N chunks`.
- Keep head branches after merge when GitHub auto-deletes them (project preference).
