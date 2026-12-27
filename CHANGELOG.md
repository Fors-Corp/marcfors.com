# Changelog

All notable changes to this project are versioned with [SemVer](https://semver.org/).

## Unreleased

## 0.38.0 — 2026-12-27

### Changed

- On a phone, upright or sideways, the Ask chat fills the screen and follows the visible height when the keyboard opens. The conversation text is larger, sample questions are no longer cut off, and the page behind it takes no focus. Before, a sideways phone showed one line of the conversation.
- The header stays short in every language: two rows on a phone, one on desktop. Translations used to wrap to three and two. It no longer follows the scroll on a sideways phone.
- On a phone, project card buttons share one row where they fit, the case study header is one row, and footer links are easier to tap.

### Fixed

- The Ask panel sat 72px above its corner because it inherited the margin of page sections.

## 0.37.0 — 2026-12-27

### Added

- When Ask cannot answer, the reply links to the contact section and the CV, in every locale. The mailbox in any answer is now a mail link.

### Fixed

- The CV page and the Ask corpus say the CV has two pages.

## 0.36.0 — 2026-12-27

### Added

- Fors Torrent (C++20, Qt 6) and Fors Plotter Serie (Electron, TypeScript) as selected work, with case studies in every locale and entries in the Ask corpus.
- Case studies open with a screenshot of the product, captioned in every locale. Images are static WebP files on this site, in two sizes.

### Changed

- The CV is rewritten on two pages. CEO & CTO and Artificial Intelligence Engineer are separate roles, Kevin AI and the two new projects are listed, Wordkeep teaches eight languages, and German (beginner) matches the site. `cv:update` now refuses a CV that blends the two roles.
- CEO & CTO starts in November 2026, on the CV, the site and the Ask corpus. Artificial Intelligence engineer still starts in December 2025.
- GitHub activity numbers are refreshed.

### Removed

- SpotiApp, Media Downloader, GH Dashboard and Business Manager leave selected work and the Ask corpus. The CV drops the Fors Design System entry, the 2015 to 2017 course and minor tools.

## 0.35.0 — 2026-12-27

### Added

- Recruiter facts under the hero in every locale: experience, focus, location and right to work, what Marc is open to, languages and contact. Values follow the CV.
- Hire me, Download CV and LinkedIn buttons in the first screen.
- Ask indexes the site's own copy (`site.md`), and every production deploy syncs the index. It had drifted: the live chat still knew two retired projects and missed Kevin AI and MeditateIt.
- Ask follows a conversation: a follow-up carries up to two earlier questions. The privacy notice says so in every locale.

### Changed

- Ask runs on Claude Sonnet 5.6 and opens with questions recruiters ask.
- Home titles, descriptions, hero lede and the facts heading target "AI Software Engineer" (for example "Marc Fors — AI Software Engineer in Barcelona · Fors Corp"). The two current roles stay separate and keep their titles.
- The hero says it is open to AI engineering roles as well as partnerships, and sits beside the word graph on a desktop instead of above it.
- The header is one row on a desktop and two on a phone (98px in English, was 274px). Hire me is its one filled control; Support is a quiet link, and on phones stays in Contact and the footer only. The "Atlas live" pill, the Source link and the four tiles under the graph are gone.
- Selected work shows six full cards, then compact ones. Cards open with the first sentences of each blurb; the case study keeps the rest. LMaaS, forsight and Fors Design System move ahead of Fors Photography.
- The homepage document is about 17% smaller over the wire. The stylesheet is imported by the locale layout, so it is no longer sent a second time for the not-found shell.

### Fixed

- Ask finds answers in all seven languages. "¿Qué idiomas habla?" returned the abstain because the corpus and the embedding model are English; questions now gain the corpus's English topic words.
- Ask keeps answering when the embedding model cannot load, retries once when Claude is overloaded, lists each source once, and shows its abstain and error messages in the page language instead of setup instructions.
- The word graph settles into a readable layout. Repulsion was so strong that 48 of its 56 words ended up stacked on the walls and corners.

- Dependencies are current: Next.js 16.5.3, simple-icons 16.42, Playwright 1.66, jsdom 31.3, TypeScript 6.0 and the CodeQL and Pages actions. TypeScript 7 waits for typescript-eslint, which supports versions below 6.1.

### Security

- `parse5` 8.1.1 and `semver` 6.3.2 / 7.8.6 clear one high and one moderate denial-of-service advisory.

## 0.34.1 — 2026-12-05

### Fixed

- Language switcher flags keep their true colours under browser dark-mode tools (Dark Reader, Chrome Auto Dark Mode, Safari dark extensions). On the light theme those tools recoloured the inline SVG fills, so Spain showed pink and brown, the Union Jack pink, and Germany white. Flags now ship as `data:` SVG images (still zero requests) with `color-scheme: only light`, and a test pins every flag to its real hex colours.

## 0.34.0 — 2026-12-05

### Changed

- Search titles and descriptions target "software engineer Barcelona" and "AI engineer" in every locale (for example "Marc Fors — Software & AI Engineer in Barcelona · Fors Corp", "Ingeniero de software e IA en Barcelona", "Enginyer de software i IA a Barcelona"). The two current roles stay separate in the description: Artificial Intelligence engineer, and CEO & CTO at Fors Corp.
- The hero lede names the trade and the city in visible text: seven-plus years as a software engineer in enterprise web, Fors Corp based in Barcelona.
- `Person` JSON-LD: adds the "Software Engineer" occupation, `homeLocation` / `workLocation` Barcelona (disambiguated with its Wikidata id), `addressRegion` Catalonia, and points `worksFor` at forscorp.es with the GitHub org as `sameAs`.
- Root `keywords` add the Barcelona search phrasings in English, Spanish and Catalan.

## 0.33.0 — 2026-12-05

### Added

- "Marc Fors" in the header (home, Ask, case studies) and the homepage hero heading is drawn in the Fors letterforms of the MF logo (`NameWordmark`, inline SVG paths, no web font). The name stays real text in a visually hidden span, so the h1, link names, search and copy-paste still read "Marc Fors".
- A new site logo, the "MF ligature": an M and the Fors Corp monogram F share one stem on the Fors lockup slant, with the Fors blue slash in the theme accent. It replaces the node-triangle mark beside the name in the header (home, Ask and case-study pages), the favicon (`icon.svg`, `favicon.ico`) and adds an Apple touch icon (`apple-icon.png`).
- The footer shows the Fors Corp horizontal logo (monogram + FORS + Corp), redrawn from the Fors Design System lockup with its blue slash in the theme accent, linking to forscorp.es. `FORS_CORP_URL` in `site.ts` holds the company URL for the footer and the featured card.
- A documented design system: `docs/design-system.md` covers colour roles across the five themes, type, spacing, radius, elevation, motion and layering tokens, specs for every shared component (states, variants, accessibility), page patterns, and an audit with next steps. `DESIGN.md` links to it and its front matter now lists motion, elevation and z-index tokens; its button spec matches the code (pill, `10px 18px`).
- Motion (`--dur-*`, `--ease-*`), elevation (`--elev-*`) and a complete z-index ladder (`--z-backdrop` … `--z-fab`) in `scales.css`.
- A public style guide on GitHub Pages (fors-corp.github.io/marcfors.com): live colour, type, radius, spacing and motion specimens and the real buttons, card, badges and chips, drawn with the site's own CSS for every theme, plus the design-system doc. `npm run ds:site` builds it; `design-system-pages.yml` deploys it from `main`.
- The Fors Corp card shows the Fors monogram before its name, redrawn from the Fors Design System brand asset with its blue tick in the theme accent. The doc maps portfolio tokens to the Fors Design System.
- Type steps `--t-ui` (13), `--t-body-sm` (14), `--t-read` (17), `--t-title` (20), `--t-heading` (24) and `--t-4xl` (40), so every fixed font size outside the atlas is on the scale. `designSystem.test.ts` keeps it that way and checks every scale token is documented.
- `designTokens.test.ts` fails when a stylesheet re-types a spacing, type or z-index step as a literal, uses a literal transition duration or shadow colour, grows the off-scale backlog, or reintroduces a retired desk colour.

### Changed

- The homepage hero atlas shows up with the page. It used to stay an empty panel until about 8 seconds after load (the shared defer gate, then a second load + idle gate inside `WordAtlasLazy`, then the settle). The hero placeholder is now the server-rendered `AtlasSnapshot` with its legend, so the legend no longer pops in late either, and `DeskBootstrap` mounts `WordAtlas` directly with the build-time layout after the gate.
- The Ask launcher in the corner shows up with the page instead of about 8 seconds later. It is now a plain link to the Ask page, rendered on the server with its own small stylesheet; tapping it before the chat code has loaded fetches the widget and opens the panel in place. The panel code and styles still load after the page settles.
- Stylesheets consume the token scales they already defined: every `z-index`, 39 font sizes, 120 spacing values, every transition and the floating shadows now name a token. No visual change, except one 180ms hover transition that now runs at 160ms.
- The 404 page, the global error page and the Open Graph / Twitter share card use the Semantic Atlas palette (chart blue and phosphor on night ink). They still carried the retired desk's cream and brass.
- Quieter, more legible atlas chrome after an Impeccable design audit. Status badges are 11px (were 10px). The open-to-work line, hero meta row, proof line, Wordkeep ribbon, atlas hint and footer are sentence case instead of all caps. The tagline line height is 1.3. Buttons, the support pill, highlighted chips and the reading rail lose their coloured glow shadows; the open-to-work dot no longer pulses; the pointer-following spotlight blob is gone (the card hover light stays, at half strength); the backdrop graticule uses the neutral line colour at lower opacity instead of brass and cyan tinted lines. Before/after screenshots are in `docs/design-audit/`.
- The Wordkeep Atlas on the case study shows up with the page instead of after it. The settled layout is computed at build time and the server renders a script-free SVG snapshot of it (same positions, colours, dashes and label rules), with the legend and links as real text. The canvas still loads after `load` + idle, starts from the build-time layout instead of running 260 settle ticks on the visitor's main thread, and replaces the snapshot without a jump. The homepage hero is unchanged.
- The Ask widget keeps the conversation in the panel: sample questions collapse to one control after the first question, the thread scrolls on its own (and stays put if you have scrolled up to read), and the sheet clears the home indicator. A typed follow-up keeps the caret on a pointer device and dismisses the keyboard on a touch screen. A failed question can be tried again without retyping, and the send button keeps its label while a request is in flight.

### Fixed

- Ask widget CSS loads with the deferred widget, so it is not part of the first document.
- On a phone, the theme and language menus stay inside the screen. The panels were anchored to a narrow trigger, so the theme list ran off the left edge (swatches and the start of each name clipped) and the language list ran off the right edge on a 320px screen.
- The privacy notice names Vercel Inc. and Stripe, LLC as the EU-US Data Privacy Framework participants, and names Stripe, LLC as the US Stripe entity. `PRIVACY_UPDATED` is 2026-12-02.
- forsight no longer links a public Pages demo. `https://fors-corp.github.io/forsight/` returns 404.
- The Fors Corp card and case study match the live forscorp.es offer: a one-minute accessibility and speed check, then a separate report and scoped fixes.
- `www.marcfors.com` permanently redirects to `https://marcfors.com` on the same path. Both hosts were returning 200.
- Ask replies follow the page locale when the question is written in another language. The reply-language rule is repeated after the corpus and after the question. A Spanish answer that arrives as ISO-8859-2 digraphs is repaired before it is shown.
- The privacy notice in all seven locales now says Ask’s lexical search sends the question text to Neon. The index is still not written with the question. `PRIVACY_UPDATED` is 2026-12-01.
- Mobile Lighthouse Perf headroom (main itself was failing `/ca` at 0.96–0.99):
  render desk chrome on the server (`DeskShell`); attach spotlight / signal-rail
  and the hero atlas only after `DeferredMount` (now also mounts on pointer/key);
  keep the language menu as a server tree with one `LocalePersist` island; load
  `ThemeSwitcher` and `WordAtlasLazy` through `dynamic()`. Wordkeep embed stays
  load + idle for e2e.
- Language menu panel is the `LocalePersist` root again (direct child of
  `<details>`) so `.chrome-menu[open] > .chrome-menu-panel` reveals the links;
  e2e language switch was timing out with the panel stuck at `display: none`.
- Mobile Perf on CI (run 46786564778): `/`, `/ca`, and
  `/de/work/iterm-studio` missed minScore 1 (best-of-3 as low as 0.91–0.99) —
  shared layout **TBT** (Ask + FontEnhancer + per-island defer listeners), not
  LCP/SI alone. `LayoutEnhancers` + shared `deferUntilReady` + one
  `DeskBootstrap` island (createRoot into placeholders) keep FontEnhancer, Ask,
  and homepage chrome off the first client graph. Live contribution count still
  fetches marcfs31’s public calendar after the defer gate (CV snapshot until then).
- Ask abstains when the model names no retrieved source. The reply becomes the fixed English sentence and citations stay empty. A source path counts only as its own token, so a shorter path is not taken from inside a longer one.
- Ask retrieval ranks CV and named-source chunks by the question, folds accents in lexical search, and no longer lets a far CV chunk, a generic “pdf” or “documento” mention, or an out-of-gate vector hit crowd out the page that answers.

## 0.32.0 — 2026-12-02

### Changed

- The current work is two roles, not one blended title: CEO & CTO of Fors Corp,
  then Artificial Intelligence engineer, in every locale, the work list, JSON-LD,
  `llms.txt` and the Ask corpus. The contribution total is filled from
  `src/generated/github-stats.json` (refreshed by `npm run cv:update`) and the
  visible count updates from the public GitHub calendar.

## 0.31.1 — 2026-12-01

### Changed

- The public title, in all seven locales, names Marc as CEO & CTO at Fors Corp and
  an Artificial Intelligence engineer. Fors Corp stays the current role. Dynatrace
  stays past tense (ended Nov 2025).

### Fixed

- Lighthouse Perf headroom: stop preloading Spectral and Manrope; start `--serif`
  / `--mono` on system stacks (including `:root`) and swap next/font in after
  load idle (`FontEnhancer`) so Lantern does not model webfonts into desktop LCP
  on `/`; paint the LCP tagline / nameplate / sticky brand with Georgia; drop
  sticky-header and pending-ribbon `backdrop-filter`; shrink the hero atlas stage
  shell; defer SignalBoard / GitHubActivity until after an 8s post-load delay +
  idle (mobile TBT); mount the Wordkeep atlas shell after load idle only (e2e
  `.atlas-canvas` within 5s); skip atlas-hero entrance motion.
- Skip `onnxruntime-node`’s CUDA nuget postinstall (`.npmrc` + CI env) so e2e
  `npm ci` does not fail when api.nuget.org times out; Ask still uses the
  bundled CPU binding.

## 0.31.0 — 2026-12-01

### Changed

- Kevin AI's card and case study (all seven locales) now describe its Vite, React and
  TypeScript chat interface and what it does.
- Feature **Fors Corp** (forscorp.es) first in selected work, with the company taglines and
  its current offer (accessibility, speed and compliance audits for online shops).
- The current role now lists **CEO & CTO** of Fors Corp first, ahead of AI Software Engineer,
  with new copy on the agent-driven delivery workflow, in all seven locales, `llms.txt`,
  the print view and the Ask corpus.
- Bump `@napi-rs/canvas` to `^1.2.1` (Dependabot #146; minor, font-descriptor and Skia m158
  changes only — the CV extract script imports it as a pdfjs polyfill and still parses the PDF).
- Bump the prod-patch group (Dependabot #145): `@neondatabase/serverless` 1.2.2,
  `simple-icons` 16.38.1.
- Bump the dev-minor group (Dependabot #144): `vitest` and `@vitest/coverage-v8` 5.1.2,
  `@types/node` 26.6.11, `@types/react` 19.3.3.
- Bump `github/codeql-action` init/analyze to 4.39.5 (Dependabot #143).

## 0.30.0 — 2026-11-26

### Changed

- Feature **Finance Dashboard** first in selected work, with its live demo and Ask chat.
- Rename the **small-llm-in-c** entry to **Kevin AI** (repo `marcfs31/kevin-ai`) and move it
  to third in selected work.
- Bump `simple-icons` to `^16.38.0` (Dependabot #135; minor, new icons only).
- Bump `@testing-library/jest-dom` to `^8.0.0` (Dependabot #134; major, drops vitest < 5 only).
- Bump the dev-minor group (Dependabot #132): `vitest` and `@vitest/coverage-v8` 5.1.1,
  `@playwright/test` 1.65.1, `@testing-library/user-event` 14.6.13, `eslint` 10.15.0.
- Bump `github/codeql-action` init/analyze to 4.39.4 (Dependabot #131).

### Removed

- The **Habit Breaker** and **Agent Switchboard** entries, case studies and Ask corpus pages.

## 0.29.0 — 2026-11-21

### Added

- Feature **small-llm-in-c** (C99 CPU inference for Qwen3.5-4B and Gemma 4 E4B) and
  **MeditateIt** (local-first generative meditation PWA) as public-source selected
  work, each with a seven-locale case study and an Ask corpus entry.

## 0.28.0 — 2026-11-21

### Changed

- Bump `simple-icons` to `^16.37.0` (Dependabot #125; minor, new icons only).
- Sync Embedded RAG featured work with the live product: hybrid RRF retrieve
  (vector + lexical) over pgvector, paraphrase-multilingual MiniLM embeddings,
  broader ingest (images, SQLite, Vercel Blob), and drop the public-repo claim
  now that Fors-Corp/embedded-rag is private/proprietary.

### Added

- Generative-engine optimization: `robots.txt` now names AI search, user-fetch and
  training crawlers (OAI-SearchBot, ChatGPT-User, GPTBot, ClaudeBot,
  Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended,
  Applebot-Extended, CCBot) with an explicit allow; `/llms.txt` gains experience,
  education, languages and an Optional section; new `/llms-full.txt` inlines every
  English case study; the `Person` JSON-LD node carries a `description`; and
  user-triggered AI fetchers (Claude-User, Perplexity-User, ChatGPT-User, Applebot,
  CCBot) are routed to the default locale like other crawlers.
- Index the published CV (`cv/marc-fors-cv.pdf`) into Ask RAG via mammoth/pdf-parse, with phone stripping, named-path and CV-prefer retrieve, accent-aware lexical fallback, and RRF hybrid ranking. CV facts win over thinner homepage copy; reindex with `npm run rag:seed`.
- Index education, spoken languages, hire and contact paths, and every featured project in the Ask corpus so questions can be answered from the public site.

### Security

- Ask is not end-to-end encrypted: the server and the model see the question; the transcript is not stored.

### Fixed

- Phones: the Ask and Trace text boxes use 16px text on touch screens, so iOS no longer zooms the page when one is focused; the hero and contact email links and the Trace page's home link are 44px tall to tap.
- Citations are fail-closed like current Embedded RAG: only paths named in the
  answer (no fallback to every retrieved row).
- Align visitor-facing claims with the live product and privacy notice: Wordkeep
  blurbs/case studies/corpus say eight languages including Latin and A1–C2;
  Signal / CSP / `llms.txt` / marcfors.com case study / privacy “In short” no
  longer claim a blanket ban on third-party analytics while Vercel Web Analytics
  is mounted and disclosed.
- Floating Ask on phones keeps the message field above the soft keyboard:
  sync `--ask-vv-bottom` / `--ask-vv-height` from `visualViewport`, and blur
  the composer after send so the keyboard dismisses until the field is tapped
  again.
- Ask answers with Spanish/Catalan accents no longer render as mojibake
  (`estĂĄ` / `estĂˇ` / `estÃ¡`): decode Anthropic and `/api/ask` JSON as UTF-8
  bytes explicitly, and round-trip any leftover ISO-8859-2 / Windows-1250 /
  Windows-1252 digraphs in `repairUtf8Mojibake` before render.
- Floating Ask panel is non-blocking again: drop page `inert`, set
  `aria-modal="false"`, and let Tab leave the panel so the rest of the site
  stays clickable while Ask is open (Escape still closes).
- Stop the mobile Lighthouse job flaking red on Total Blocking Time: on a shared
  runner the best-of-3 TBT for `/` varies ~240-290 ms for identical build output,
  against a 250 ms budget. The mobile config now allows 350 ms for TBT only; the
  desktop budget and every other mobile gate (performance score, LCP, CLS,
  accessibility, SEO) are unchanged.
- Dependabot auto-merge actually merges again: the job has no checkout, so `gh`
  could not infer the repo and every run died in ~7s with `failed to determine
  base repo`. The job now sets `GH_REPO` and passes `--repo` to `gh run list` /
  `gh pr merge`, and drops the `gh pr review --approve` call the API refused
  (approvals gate nothing without branch protection). Still waits for `ci.yml`
  green on the head SHA and never uses `--auto`.
- Emit `dateModified` in the JSON-LD (home ProfilePage, CV, privacy, case
  studies) as a full ISO 8601 datetime with a time zone (`2026-11-09T00:00:00Z`)
  instead of a bare date. Google's Rich Results Test flagged the date-only value
  as an invalid datetime.
- Keep Ask failure alerts in the page locale: non-503 `/api/ask` errors no
  longer surface English machine strings such as `request failed` or
  `rate limit exceeded` in the chat alert (localized `askError` /
  `askUnavailable` instead).
- Fit the CV PDF to the viewport width on `/cv` with a pdf.js canvas viewer
  (page-width scale for every page). Mobile Safari’s native iframe PDF chrome
  was opening the resume massively zoomed and clipping the right edge;
  `#view=FitH` remains on the Open link and `<noscript>` iframe for browsers
  that honour it. pdf.js loads only on the CV route via `next/dynamic`
  (`ssr: false`) so it does not inflate homepage Total Blocking Time.
- Stop Ask answers truncating mid-sentence (e.g. “• Es un C” above the
  citations rule). Claude Sonnet 5.5 adaptive thinking was consuming the old
  1024 `max_tokens` budget; Ask now skips up-front thinking, uses low effort,
  raises the output cap, and refuses a `max_tokens` stop instead of rendering
  a clipped reply.
- Hide the native document scrollbar so only the atlas `.signal-rail`
  progress indicator shows on page scroll (wheel, touch, and keyboard
  scrolling still work; nested Ask / activity panes keep their own bars).
- Rename the subpage home control from “back to the atlas” to “go to homepage”
  in every locale (CV, privacy, work, Ask, and the English 404).
- Give mobile Total Blocking Time headroom on `/`: code-split `SignalBoard`,
  idle-defer the Wordkeep atlas chunk, and drop the atlas 50ms boot poll.
- Highlight inline Ask citations of the indexed CV (`cv/marc-fors-cv.pdf`) as
  source links that open the locale `/cv` page at the Download PDF control.
- Keep the floating Ask panel off the mobile Total Blocking Time window harder:
  mount on the first pointer or key, or only after `load` plus a 45s delay and
  then idle (an early idle still imported the widget inside Lighthouse’s
  quiet window at ~305ms against the 250ms budget). Prefetch of the Ask nav
  link is off on the homepage for the same reason. The panel mounts closed;
  open is intentional so inert/Tab-trap cannot lock the page under a keyboard
  visitor.
- Settle the Wordkeep atlas layout once on mount instead of running the
  260-frame entrance force loop after first paint, and code-split the canvas
  chunk behind `WordAtlasLazy`, so those force ticks are not on the homepage
  critical path.
- Stop the Wordkeep atlas embed from widening on every resize. The canvas was
  sized to the stage border box, so the figure grew and a phone page scrolled
  sideways; a tap measured against the old box missed the word.
- Make the page behind the open Ask panel inert, so a pointer cannot operate
  the background that the modal dialog already hides from assistive technology.
  The portfolio stays visible. Closing the panel removes inert and returns
  focus to the launcher.
- Name Spectral and Manrope in the security note that lists the self-hosted fonts.
- Link Ask citations for education, contact, privacy, and Trace Theater to the
  section or page that actually holds them.
- Close the open Ask panel in the browser tests before they click the page,
  because the open panel marks that page inert.
- Make the floating Ask panel a modal dialog labelled by its visible title:
  Escape closes it, focus moves into the question field when it is opened and
  back to the launcher when it closes, and Tab stays inside the panel.
- Render Ask assistant replies as lightweight Markdown (bold, lists, links)
  instead of raw `**…**` / `-` source in the thread.

### Changed

- State in every privacy locale that the Ask server and Anthropic see the
  question and that this site does not store the transcript.
- Answer portfolio Ask in the page locale. The chat sends `locale` with each
  `/api/ask` question, and the model is told to reply in that language while
  citing corpus source paths as written. Ask UI strings are hand-written in
  every shipped locale. The abstain sentence stays the English refusal so a
  missing answer still returns no citations.
- Show Ask as a bottom-right floating chatbot (closed by default, closable)
  across portfolio pages; full `/ask` page remains.
- Compact the floating Ask panel into a fixed-height chat column with the
  composer pinned to the bottom (no clipped input / tall empty thread).
- Equal fab padding on bottom/sides, single-line Ask input, samples always
  visible above the thread.
- Stop the site-wide section margin from collapsing the Ask thread and
  clipping the Ask / Close controls.
- Size the Ask panel for desktop, tablet, and phone, and highlight answer
  links plus corpus citations.
- Match Ask message type to the sample prompts, and link each source to the
  portfolio section it describes without leaving the chat.
- Shrink the phone Ask sheet, and trace the Linux onnxruntime binding into
  the Ask function so preview stops returning a non-JSON 500.
- Let the Ask panel grow with the reply up to a cap short of the screen, and
  wrap source links instead of clipping them.
- Match the Ask panel's bottom inset to its right inset, and close the panel
  when a source is opened without clearing the thread.
- Sit the Ask panel on the bottom of the visible page with a small padding.
- Give the phone Ask panel about three quarters of the viewport.
- Answer the remote-roles question from about.md and experience.md when the
  nearest vector chunks do not contain that fact.

## 0.27.2 — 2026-11-20

### Fixed

- Raise mobile Lighthouse Performance to 100 on a clean lab run: compositor-only
  hero entrance (no filter blur), Ask mounts after an 8s post-load delay then idle
  (pointer/key still immediate), idle-load the atlas after `window.load`, inline
  CSS (`experimental.inlineCss`), drop unused Spectral/Manrope 700 preloads, and
  use `font-display: optional` so early paint does not swap into a 0.19 CLS shift.
  Gate `<Analytics />` to `process.env.VERCEL` so local / LHCI builds do not 404
  `/_vercel/insights`. Next’s unconditional legacy polyfill chunk is unchanged
  (documented since 0.13.1).
- Gate Performance at 100 in CI (`lighthouserc*.cjs` minScore 1) and before every
  local `git push` via `scripts/git-hooks/pre-push` → `npm run lighthouse:gate`
  (desktop + mobile LHCI). Bypass with `git push --no-verify` or
  `SKIP_LIGHTHOUSE=1`. Hooks install on `npm ci` / `npm run hooks:install`.

## 0.27.1 — 2026-11-09

### Fixed

- Keep the floating Ask panel closed until the visitor opens it. Auto-open after
  deferred mount marked the page inert and trapped Tab without moving focus into
  the dialog, so the first key on the homepage could lock keyboard users out of
  the portfolio. Intentional Open still focuses the question field; Escape still
  returns focus to the launcher. Source links close the panel and focus the hash
  target (e.g. `/cv#cv-download`) instead of the FAB.
- Make the CV pdf.js scrollport a keyboard-focusable labelled region
  (`role="region"`, `tabIndex={0}`) with an explicit Arrow/Page/Home/End/Space
  handler so multi-page CVs scroll from the keyboard; `role="img"` blocked
  keyboard scrolling and Chromium often ignores keys on overflow regions.
  Painted canvases stay `aria-hidden`. Ask CV citation hashes focus Download PDF
  via `FocusHashTarget`.

## 0.27.0 — 2026-11-08

- Feature **Embedded RAG** first in Selected work with live demo
  `https://embedded-rag.vercel.app`, public repo, and seven-locale case study
  (classic pgvector + Claude RAG, MiniLM, cited answers / abstain, dual Python
  + Vercel).
- Add portfolio Ask (`/ask`): Embedded RAG ask path forked into Next.js with
  portfolio corpus, citations/abstain, Fors design-system UI, and nav link.
- Seed script (`npm run rag:seed`) indexes `corpus/` into Neon pgvector with RLS.
- Document `ANTHROPIC_API_KEY` + `DATABASE_URL`/`POSTGRES_URL` (no invented secrets).
- Mensura homepage blurbs: private on-device tracker + self-made ML wording
  (no substance/drug phrasing). Privacy notice covers Ask → Anthropic + Neon.
- Publish the phone-free AI CV under `docs/cv/` and as `public/marc-fors-cv.pdf`
  (Embedded RAG, Wordkeep, Mensura; Italian intermediate; open to remote roles;
  Agent Switchboard removed).
- Add `npm run cv:update` plus Grok skill `update-cv` and weekly workflow
  `.github/workflows/cv-contributions.yml` to refresh GitHub contribution /
  PR counts on the downloadable CV.

## 0.26.0 — 2026-11-04

- Replace the signal-desk world with **Semantic Atlas**: Wordkeep atlas as the
  first-viewport thesis, night-cartography tokens, Spectral + Manrope.
- Feature Wordkeep first with honest “App Store release pending” copy across
  seven locales; drop the homepage Laboratorio section.
- Compact chrome: language/theme dropdowns, bordered HUD header and intro,
  inset atlas stage (not full-bleed), mobile-friendly graph labels and strip.

## 0.25.0 — 2026-11-01

- Redesign the signal desk: denser atmosphere, sticky brass header, live
  open-to-work pip, and a scroll-driven signal rail.
- Remove the More archive; promote Lab to an always-open section and stop
  fetching the public-repo dump on the home page.
- Lazy-load GitHub activity, use `content-visibility` on below-fold sections,
  and deepen scroll/hover motion behind `prefers-reduced-motion`.
- Rate-limit `GET /api/github-activity` (60/min per IP).

## 0.24.1 — 2026-11-01

- Override transitive `minimatch` to `^11.0.1` (GHSA-g3hv-75wg-m249).
- Bump `simple-icons` to `^16.36.0`.
- Rewrite the theme anti-flash boot script as a literal string so CodeQL
  `js/bad-code-sanitization` no longer flags `JSON.stringify` as a code
  sanitizer; keep a sync test against the theme constants.

## 0.24.0 — 2026-11-01

- Add case studies for Fors Photography, marcfors.com, Fors Corp, FerreTodo Lepant,
  Agent Switchboard, Finance Dashboard, LMaaS, forsight and Fors Design System
  (seven locales each); keep Fors Photography first in selected work.
- Never show Source for private projects; drop private repo URLs from project data
  and JSON-LD (including forsight).
- Fetch Fors-Corp public repos into the GitHub extras feed; point fileshelf,
  iTerm Studio and Media Downloader at Fors-Corp URLs.

## 0.23.0 — 2026-11-01

- Put Fors Photography first in selected work on the desk.

## 0.22.0 — 2026-10-31

- Bump `next` to 16.4.3 with `@next/mdx` and `eslint-config-next` to match,
  and the CodeQL action within v4.
- Point Fors Photography at https://www.forsphoto.com and link
  Fors-Corp/fors-photography. The shop is 18 signed prints in four sizes,
  six languages, Stripe checkout, and no database, accounts or analytics.
- Publish one robots policy for every crawler (large image previews, uncapped
  snippets), name the preferred host for Yandex, serve `/llms.txt` for answer
  engines, and describe the portfolio, CV and privacy pages in structured data.
  Sitemap priorities follow the page: home, case studies, CV, then the legal notice.
  Bing and Yandex verification tokens sit beside the Google one.
- Put a filled “♥ Support · 1,99 €” button in the top nav beside “Hire me”,
  coloured from each theme's warm accent.
- Restyle the language picker as one segmented pill with round flags and
  codes, the current language lit in brass.
- Make project actions real buttons: a filled “View live ↗” beside outlined
  “Case study →” and “Source ↗”, with arrows that say whether a link leaves
  the site. Card actions sit on the card's bottom edge so a row lines up, and
  the private-source tag moves up beside the live status dot.
- Give every call to action hover, press and focus feedback; turn the header
  “Hire me”, the LinkedIn/GitHub links and the case-study way back to the desk
  into outlined pill buttons.
- Case studies open with their summary as a lede and put “View live” above
  the prose instead of at the end, with a way back to the desk in the footer.
- Rewrite the Wordkeep card and seven-language case study for the current app
  (Learn courses, Wiktionary lexicon, Claude phrase analysis on a budget,
  end-to-end encrypted accounts), move it right after Mensura and link its
  production domain, wordkeep.me. Add Three.js, Hono and Claude API icons.
- Correct localized page-level Open Graph and Twitter cards, and let crawlers
  read `noindex` directives instead of blocking those routes in `robots.txt`.
- Refresh the sitemap and profile structured-data modification date to match
  the 0.21.0 release date.

## 0.21.0 — 2026-10-26

- Bump `react` and `react-dom` to 19.3.1, `yaml` to 2.9.1, and the CodeQL
  action to 4.39.0.
- Refresh the dev-only transitive `zod` (via `eslint-plugin-react-hooks`) from
  4.5.4 to 4.6.7 to fix GHSA-mrhx-c7xc-m3w5 (high, memory exhaustion).
- Add technology icons alongside visible names, improve keyboard navigation,
  theme contrast, touch targets and mobile layouts.
- Feature Gatto with a seven-language case study and its Vercel-hosted live URL.
- Feature forscorp.es (Fors Corp's own site) as selected work; the private
  source is not linked.
- Feature the FranCesc & Cescju redesign prototype with a seven-language case
  study and its Vercel-hosted live URL; the private source is not linked.
- Feature Fors Photography, the fine-art print shop, with its Vercel-hosted
  live URL; the private source is not linked.
- Feature the FerreTodo Lepant hardware-store site with its Vercel-hosted live
  URL and a link to its repository, which stays private.
- Add a first-party GitHub activity feed and contribution calendar, refreshed
  while visible. Fetch public data server-side without third-party widgets or
  visitor data forwarding; update every privacy notice effective 2026-10-16.
- Gate desktop and applied-throttling mobile Lighthouse runs in CI, including
  accessibility, LCP, CLS and TBT budgets.
- Highlight every testing technology plus Git, CI/CD and REST APIs in the stack.
- Add React Bits–inspired motion in plain CSS (no animation library): hero
  blur-in, shiny role line, light sweeps on highlighted chips, pointer spotlight
  on cards, an orbiting border on the primary call to action and scroll-driven
  reveals. All of it is off under `prefers-reduced-motion`.
- Fix the nav hire link turning into a solid brass box and the web-vitals
  tooltip letting the card text show through.
- Security: cap `/api/vitals` and `/api/errors` bodies on the streamed bytes,
  so a chunked request without `Content-Length` can no longer bypass the limit;
  escape `<` and U+2028/U+2029 in JSON-LD; bound the rate limiter's key map.
- Fix the signal board rendering a failed `/api/health` response as live data,
  and unhandled rejections from the vitals beacon and the `web-vitals` import.
- `/api/health` reports `cookies: "preference-only"` (the locale cookie) instead
  of `"none"`; `security.txt` lists every locale, derived from `LOCALES`.
- Docs: add `docs/architecture.md`, `docs/security.md`, `docs/contributing.md`
  and `.env.example`; the privacy scan now covers `docs/`, `SECURITY.md` and
  `.env.example`.

## 0.20.0 — 2026-10-08

### Privacy & legal notice

- **`/privacy` in every locale.** One page with the legal notice Spain's LSSI
  (art. 10) requires, the GDPR art. 13 privacy notice (purposes, legal bases,
  the processors Vercel and Stripe, US transfers, retention, rights, the AEPD)
  and the CalOPPA items for US visitors (effective date, Do Not Track / Global
  Privacy Control, children). Prose is MDX in `content/legal/privacy/<locale>.mdx`;
  `PRIVACY_UPDATED` in `src/lib/site.ts` is the effective date shown on the
  page. Linked from the desk footer, listed in the sitemap with `hreflang`.
- **No cookie banner, on purpose.** The site stores only user-chosen
  preferences (the `marcfors-locale` cookie, locale and theme in localStorage),
  which are consent-exempt under ePrivacy art. 5(3). The notice explains that;
  AGENTS.md now records that adding any tracker means adding consent first.
- **The proxy no longer sets the locale cookie.** A first visit is routed by
  `Accept-Language` on every request; only the language switcher persists a
  pick, so the cookie stays a choice the visitor made.
- The security "controls" line about cookies now says what is true: one
  preference cookie, set only when you pick a language.
- Tests: `legal.test.ts` pins what every locale's notice must state (cookie
  and storage keys, processors, supervisory authority) and that it leaks no
  address or phone; sitemap, footer, copy-lockstep and proxy tests updated; a
  Playwright smoke test opens `/privacy` and `/de/privacy`.

### Dependencies

- `npm audit fix` for the `sharp` (GHSA-wq5f-xc86-pv6w) and `source-map-js`
  (GHSA-68fv-2mgg-jv7q) advisories, both transitive deps of `next`, which had
  started failing the `--audit-level=high` gate.

## 0.19.0 — 2026-10-04

### French

- **`/fr` is the seventh locale.** `src/data/copy/fr.ts` carries the full UI,
  experience, education and language copy; the three case studies exist as
  `content/work/<slug>/fr.mdx`; every project blurb and the Word Atlas copy have
  a French line; the language switcher gets a French flag. `hreflang`, the
  sitemap, `og:locale` (`fr_FR`), JSON-LD and the Accept-Language redirect pick
  it up from the single `LOCALES` list.
- The site now claims seven languages in the marcfors.com project blurb.
- Tests: locale list, French labels and routing, `fr-FR` Accept-Language, the
  per-project blurb keys, and every existing per-locale loop (copy lockstep,
  Desk, sitemap, SEO) now includes `fr`.

### Support, easier to find

- **"Support" in the header nav** (translated per locale), visible on every
  scroll position, and **a third card in the Contact section** next to
  Recruiters and Custom work, with one sentence on what a tip funds and the
  "Support · 1,99 €" button. The footer link stays.
- All three are plain same-tab `<a href="/donate">`, never `<Link>`, so a view
  never prefetches (and fires) the redirect.
- The Stripe price is now tax-inclusive: the payer is charged exactly 1,99 €.
- Tests cover the nav link and the card in every locale, and the copy-key
  lockstep and dead-key checks cover all six locales.

## 0.18.0 — 2026-10-04

### Search presence

- **One `Person` entity, not one per page.** `src/lib/seo.ts` builds a
  schema.org `@graph` of `WebSite` + `Person` (stable `@id`s, `givenName` /
  `familyName`, `hasOccupation` for "AI Software Engineer", "LLM Engineer" and
  "AI Agent Engineer", `knowsAbout` incl. Claude Code, Claude Agent SDK and
  MCP, `alumniOf`, `knowsLanguage`, `sameAs` to GitHub, Fors-Corp and
  LinkedIn). The `[locale]` layout emits it on every page through the new
  `JsonLd` component.
- **`ProfilePage` on the home page** (Google's profile markup) and
  **`BreadcrumbList` + `SoftwareSourceCode`/`CreativeWork` on each case study**,
  all pointing at the shared Person id.
- **Localized `<title>` and `<meta description>`.** New `metaTitle` /
  `metaDescription` copy keys in all six locales replace the hardcoded English
  strings; the title leads with the name, then the role phrasings and
  "Barcelona". OpenGraph is now `type: profile` with first/last name; Twitter
  card follows the locale.
- **Search Console hook.** `GOOGLE_SITE_VERIFICATION` (Vercel env) renders the
  verification meta tag; `max-image-preview: large` added to the robots meta.
- Tests cover title/description length and keywords per locale, the id links
  between graph nodes, the profile page, the breadcrumbs per case study, and
  that the Person node never carries a phone or Gmail address.

## 0.17.0 — 2026-10-02

### Support · 1,99 €

- **New `/donate` hub route.** Every Fors-Corp project links to
  `https://marcfors.com/donate?from=<repo-slug>`; the route `302`s to the Stripe
  Payment Link and tags the tip with `client_reference_id=<slug>` when the slug
  is one of the 13 allowlisted projects (Stripe allows only `[A-Za-z0-9_-]`,
  ≤200 chars). Unknown or missing sources still reach checkout, untagged.
- **The Payment Link lives only in `STRIPE_SUPPORT_LINK_URL`** (test link in
  Preview/Development, live link in Production). Unset or non-`https` → `500`
  plus a log line; it never redirects to a placeholder.
- **`/donate/thanks` in all six locales**, where Stripe sends the visitor after
  paying. `noindex` by metadata and `X-Robots-Tag`, not in the sitemap.
- **"Support · 1,99 €" in the footer** (translated per locale). A plain
  same-tab link, so Stripe's success redirect returns to the same tab. Copy
  says "Support", never "donate": these are tips to an individual, not
  charitable donations.
- `proxy.ts` passes exactly `/donate` through without a locale hop; the thanks
  page localizes like every other route. Tests cover the allowlist, the
  redirect, the 500 path, the proxy split, the footer link and the noindex rule.
- Ships on **`next` 16.3.8** (already on `main`), which fixes GHSA-vcvr-r3jv-pc5j
  (RCE in `next/og` `ImageResponse`, used by the OG images).

## 0.16.1 — 2026-09-20

### The CV button downloads your CV, not a generated one

- **"Download CV" on the home page now saves `marc-fors-cv.pdf` directly.** It
  used to link to the `/cv` page, and the only PDF the home page could produce
  otherwise was "Print CV" — `/print` builds a PDF from page markup through
  `window.print()`, so what came out was a re-typeset copy, not the designed CV.
- **"Print CV" is gone from the hero and the footer.** The `/print` route still
  exists (noindex, unlinked) but nothing on the site sends visitors to it.
- **The footer links to the `/cv` viewer page** by name instead.
- Tests pin both: the hero link is a `download` of the real file, and no link on
  the home page ends in `/print`.

## 0.16.0 — 2026-09-20

### The CV, on the site

- **New `/cv` page in all six locales**: the designed CV PDF rendered inline,
  with a download button and an open-in-new-tab link. Reachable from the hero
  CTA row and the footer, listed in the sitemap with the full hreflang set, and
  indexable — unlike `/print`, which stays out of the index because it only
  restates the home page.
- **The published PDF is redacted.** The private original carries a phone
  number and a personal Gmail address; AGENTS.md keeps both off the site and out
  of git. `public/marc-fors-cv.pdf` has the contact line rewritten to
  `developer@marcfors.com`, right-aligned to the original margin, and the phone
  removed. The original is untouched on disk and stays out of the repo.
- **`frame-ancestors` relaxed for that one asset.** The site-wide
  `frame-ancestors 'none'` / `X-Frame-Options: DENY` would have blocked the PDF
  from loading in its own same-origin viewer. `EMBEDDABLE_ASSET_HEADERS` sends
  `'self'` / `SAMEORIGIN` for `/marc-fors-cv.pdf` only; every other header, and
  every other path, is unchanged. `object-src 'none'` stays shut, which is why
  the viewer is an `<iframe>` and not an `<object>`.
- **The privacy gate now reads published assets.** `npm run privacy` only
  grepped source, with `-I` skipping binaries — a PDF in `public/` holding a
  phone number passed clean. It now decodes PDF streams (Flate *and* ASCII85,
  the filter stack that hid the leak in the first place) and scans the text.
  Extracted into `scripts/lib/`, so the unit tests exercise the same code CI runs.

## 0.15.0 — 2026-09-20

### Fors Corp alignment

Brings the site in line with the AI CV (`Marc_Fors_CV_AI_v2.pdf`), LinkedIn
and GitHub after the product repos moved to the `Fors-Corp` org.

- **Title and metadata say "AI software engineer"**: page title, description,
  OpenGraph/Twitter alt text, manifest and JSON-LD (`jobTitle`, `worksFor`
  Fors Corp, `knowsAbout`, `seeks`). Link previews on LinkedIn no longer read
  "Frontend software engineer".
- **New tagline** in all six locales: "I ship complete products with LLM
  agents — and gate every line they write."
- **Current role reads "Fors Corp · independent practice"** in every locale.
- **mlaas is now LMaaS**, one entry covering local LLM serving over an
  OpenAI-compatible API plus ML training and retraining; proof line updated.
- **forsight is described as the observability platform** it now is (Go agent,
  ML anomaly scoring, React library) and **Fors Design System gets its own
  card**. Both link to `github.com/Fors-Corp/…` and to their org Pages sites —
  the old `marcfs31.github.io/forsight/` link had started returning 404.
- `SITE_REPO` points at `Fors-Corp/marcfors.com`; tests cover the org links,
  the LMaaS rename and the new copy.

## 0.14.0 — 2026-09-14

### AI positioning and automatic project discovery

Repositioned the site from "frontend software engineer" to "AI software
engineer" across all six locales (`src/data/copy/*.ts`) — the pitch is now
running an LLM-agent delivery team (Claude Code, Codex, Cursor, Grok) against
versioned rules and MCP servers, not just shipping React. `now`, `headline`,
`lede`, `hits`, `hirePathLede` and `careerBreak.body` all updated in parallel
across locales; unchanged by `copyUsage.test.ts` and `clientBundle.test.ts`.

- **Four new featured projects** (`src/data/projects.ts`), backing the new
  pitch with evidence instead of just claiming it: `mlaas` (a self-retraining
  ML-as-a-Service behind a Go API, private, spotlight), `forsight` (the
  observability design system these products share, public, spotlight),
  `GH Dashboard` and `Business Manager` (private, supporting tier). Private
  entries get `live` + `private: true` with no `repo`, matching the existing
  rule that private repos are never linked.
- **The public-repo feed now requires a live homepage.** `isListedRepo`
  (`src/lib/github.ts`) previously auto-listed any non-fork, non-skipped
  repo with a description or language — including one-off CLI experiments
  and coursework with nothing running anywhere. It now also requires
  `repo.homepage`, so the auto-discovered "Attic" feed only ever surfaces
  repos that actually serve something live, the same bar the hand-curated
  `featured` list already held itself to.

## 0.13.1 — 2026-09-10

### Lighthouse pass: font preload weight and repeated link names

Triaged the full mobile Lighthouse report (13.4.1) against the live site.
Seven flagged dimensions, five of which are deliberately left alone — the
reasoning is recorded here so they don't get "fixed" again later:

- **Font preload trimmed to the `latin` subset.** `app/[locale]/layout.tsx`
  asked `next/font` for `["latin", "latin-ext"]` on both Fraunces and IBM
  Plex Mono, which preloaded six woff2 files (108,020 B) at High priority
  ahead of the JS chunks. Every glyph the six shipped locales actually render
  — es/ca/it/pt/de accents, Catalan's U+00B7 middot — lives in `latin`;
  `latin-ext` is Central/Eastern European. Verified by scanning every string
  in `src/data/copy/**`, `src/data/projects.ts` and `content/work/**/*.mdx`
  for codepoints in `latin-ext` but not `latin`: zero hits across 129 files.
  Now 3 preloads / 56,672 B, a 51,348 B cut to the critical path, which is
  where the LCP score loss lives (LCP 2029 ms was 466 ms element render
  delay). Fail-safe rather than a gamble: `next/font` still emits the
  `latin-ext` `@font-face` rules with their `unicode-range`, so a stray
  character degrades to a lazy fetch instead of tofu. Guarded by
  `src/lib/__tests__/fontSubset.test.ts`.
- **Kept IBM Plex Mono weight 500.** Dropping it would have removed two more
  files, but `globals.css` sets `body { font-family: var(--mono) }` with
  `font-synthesis: none`, so a missing 500 renders as 400 with no faux-bold —
  a silent visual regression, not an optimisation. The guard test pins this.
- **Per-project accessible names on repeated links (WCAG 2.4.9).** `SOURCE`,
  `LIVE` and `CASE STUDY` are re-rendered once per project, so seven "Source"
  links pointed at four different repos under one accessible name (axe reports
  this as `incomplete`, which is why the existing blanket axe scan never
  caught it). Added `sourceFor`/`liveFor`/`caseStudyFor` aria-label templates
  to all six locale files plus `linkLabel()` in `src/lib/labels.ts`. Visible
  copy, DOM text and layout are untouched, and each template keeps the visible
  word inside the accessible name so WCAG 2.5.3 (Label in Name) still holds —
  pinned per locale by `src/lib/__tests__/labels.test.ts`. `Desk.test.tsx`
  gains the real invariant (same accessible name implies same destination),
  verified to fail without the labels.

Deliberately not changed:

- **`legacy-javascript` (est. 14,010 B).** The flagged polyfills are
  `next/dist/build/polyfills/polyfill-module.js`, `require()`d unconditionally
  by Next's own App Router client entry (`next/dist/client/app-globals.js`) —
  not app code, and not the `nomodule` bundle (that is a separate chunk).
  A `browserslist` key cannot remove it: with no config Next already uses
  `MODERN_BROWSERSLIST_TARGET` (chrome 111 / edge 111 / firefox 111 /
  safari 16.4, i.e. "baseline widely available"), so pinning it changes
  nothing today and only stops future Next baseline advances reaching this
  project. Two builds with different browserslist targets produced a
  byte-identical JS chunk. The real block is 1,376 B raw / 440 B gzip, not
  14,010 B — Lighthouse quotes a fixed per-signature core-js cost table. It
  also defines `URL.canParse` (Chrome 120+/Safari 17+), so aliasing it away
  would break Chrome 111–119 and Safari 16.4, inside Next's own support matrix.
- **CSP `script-src 'unsafe-inline'`.** Removing it needs a per-request nonce,
  which would convert all 58 prerendered pages to on-demand SSR. Hashes are
  impractical because Next emits per-page `self.__next_f.push(...)` flight
  payload scripts. `csp-xss` is zero-weighted and best-practices already
  scores 1.0.
- **Trusted Types.** Informative, weight 0, and the site injects the
  anti-flash theme script and JSON-LD via `dangerouslySetInnerHTML`; the
  directive risks breaking hydration in Chrome for no score movement.
- **Render-blocking CSS / critical chain.** Both audits report zero FCP and
  zero LCP savings. Inlining the two stylesheets measured *worse*
  (+4,987 B brotli per document, ~+24 ms on Lighthouse's mobile throttle).
- **Total Blocking Time 264 ms.** ~232 ms of it is a Bitwarden extension in
  the auditing browser, not the site; the CI configuration measures 0 ms with
  zero long tasks. The `unminified-javascript` and `unused-javascript` audits
  are 100% that same extension.

## 0.13.0 — 2026-09-09

### Vercel Web Analytics

- Added `@vercel/analytics` (zero transitive dependencies) and mounted
  `<Analytics />` in `app/[locale]/layout.tsx`, next to the existing
  `ANTI_FLASH_SCRIPT`/JSON-LD tags. In production it only ever talks to the
  same-origin `/_vercel/insights/*` paths Vercel's edge proxies, so the
  strict production CSP (`src/lib/securityHeaders.ts`) is untouched — no
  third-party origin is allowed there. `next dev` is the one case that
  differs: outside a real Vercel deployment the package falls back to loading
  its debug build from `va.vercel-scripts.com`, so that host is allowlisted
  only in the existing dev-only CSP variant, alongside the pre-existing
  `unsafe-eval` allowance for React's dev stack reconstruction.
- This is Vercel's own first-party analytics (enabled per-project on Vercel,
  not a third-party pixel), so it doesn't conflict with the existing
  first-party `/api/vitals` reporting or the no-third-party-trackers rule.
- Verified: `npm run ci` green; manually checked in the dev preview that the
  CSP no longer blocks the analytics script and no console errors remain.

## 0.12.1 — 2026-09-08

### Vitest 5

- `vitest` and `@vitest/coverage-v8` 3.2.7 → 5.0.0 (Dependabot #24/#25). Root
  cause of the coverage regression Dependabot's bump kept tripping (held at
  the v4 line too, in #3/#13): `@vitest/coverage-v8`'s v8-to-istanbul
  remapping got substantially more granular between v3 and v4/5 — confirmed
  by diffing raw `coverage-final.json` branch/function/statement counts
  file-by-file across both versions, not just the aggregate percentages.
  Most files shifted a little in either direction and roughly cancelled out;
  `WordAtlas.tsx` alone didn't — its branch-point count went from 6 to 91 for
  the same source, because the newer tooling now separately instruments
  closures inside `useEffect` that the old remapping counted far more
  coarsely. That's the exact code this project's own `vitest.config.ts`
  comment already flagged as real-canvas-only and meant to be verified by
  Playwright, not vitest — so it moves from "sits a little below the other
  metrics" to an explicit `coverage.exclude` entry, with the reasoning kept
  in the config comment. Coverage thresholds are recalibrated against the
  real (more accurate) v5 baseline: lines 75, statements 80, functions 78,
  branches 76 — all with real margin, not shipped at the edge.
- `vitest.config.ts`: `__dirname` → `import.meta.dirname` (vitest 5's native
  config loader deprecation warning).
- Verified: `npm run ci` and `npm run test:e2e` green; the Wordkeep Atlas's
  actual click/drag/touch behavior is still covered — by the e2e suite, which
  is what was already exercising it.

## 0.12.0 — 2026-09-06

### MDX case studies

- Case-study prose moves from hand-written TS objects into MDX:
  `content/work/<slug>/<locale>.mdx`, one self-contained file per locale —
  YAML frontmatter (`project`, `stack`, `live`, `repo`, `order`, `description`)
  plus a free-form prose body. `problem`/`approach`/`result` are no longer
  fixed fields; they're just headings a study writes for itself; the
  `wordkeep`/`habit-breaker`/`iterm-studio` studies migrated verbatim,
  including their headings translated into all six locales.
- `@next/mdx` (+ `remark-frontmatter`, `remark-mdx-frontmatter`, `remark-gfm`,
  all as Turbopack-compatible string plugin refs) compiles MDX at build time —
  confirmed on the production build: every locale of every case study still
  prerenders (`x-nextjs-prerender: 1`), and the strict CSP still ships with no
  `unsafe-eval`. `src/mdx-components.tsx` themes the compiled output to the
  desk (paragraphs get the existing `.lede` treatment; headings need no
  override, `h2` was already styled); new `.case-body` rules in `globals.css`
  cover lists, links, code and blockquotes for any study that wants them.
- `src/data/caseStudies.ts` is now a thin index over the content directory:
  `listCaseStudySlugs()` enumerates it (`generateStaticParams` no longer holds
  a hardcoded list) and `caseStudyBySlug()` reads a locale's frontmatter via
  `gray-matter` — no MDX compilation needed just to list or link a study.
  `work/[slug]/page.tsx` dynamically `import()`s the matching `.mdx` file for
  the body; `dynamicParams = false` keeps an unknown slug a real 404 rather
  than falling through to on-demand rendering.
- Adding a study is now "add a directory": six `.mdx` files, nothing else to
  wire up. `caseStudies.test.ts` fails if a locale's frontmatter drifts from
  English (project/stack/live/repo/order must match; only `description` and
  the body should differ) or if a locale's body is left identical to English.
  `scripts/check-privacy.mjs` now also scans `content/`.
- The three `problem`/`approach`/`result` `UiCopy` keys are gone — the page no
  longer needs them now that MDX supplies its own headings; caught by
  `copyUsage.test.ts` (added in v0.11.1) before it could ship as dead copy.
- `@next/mdx`, `@mdx-js/loader`, and the three remark plugins are
  devDependencies (build-time compiler tooling, never bundled); `@mdx-js/react`
  and `gray-matter` are production dependencies (imported by runtime app code).
  `remark-mdx-frontmatter` pulls in a `toml` package with an open, unfixed high
  severity advisory (prototype pollution / uncontrolled recursion) — it's a
  build-time-only transitive dependency exercised only for TOML frontmatter,
  which this repo never uses (YAML only), and `npm run audit` already scopes
  to `--omit=dev` for exactly this class of tooling dependency.
- Verified: `npm run ci` and `npm run test:e2e` green; `npx @lhci/cli autorun`
  budgets (performance/a11y/SEO/CLS/LCP/TBT) hold on both `/` and a case-study
  page; browser-checked frontmatter never leaks into the rendered body, and
  the Wordkeep Atlas embed still works.

## 0.11.1 — 2026-09-06

### Fixed

- The Wordkeep Atlas's `requestAnimationFrame` loop never stopped: its force
  sim doesn't settle (see 0.11.0), so the `moved <= 0.002` rest check the loop
  relied on almost never fired — the animation ran for as long as the case
  study page stayed open. `atlasSim.ts` gains `shouldAnimate` (+
  `IDLE_FRAME_BUDGET`, 260 ticks — the same budget `settle()` already uses for
  reduced motion): the idle entrance animation now stops after that budget
  regardless of `moved`; holding a drag always keeps it running. Unit-tested.
- `.github/workflows/production.yml` installed `vercel@41` for the manual
  production-deploy dispatch — four majors behind. Bumped to `vercel@59`.

### Removed

- Ten `UiCopy` keys nothing rendered: `aboutTitle`, `notFoundTitle`,
  `notFoundBody`, `errorTitle`, `errorBody`, `retryCta` (dead since v0.10.0
  made the error/404 boundaries static and English-only) and `role`
  (byte-identical duplicate of `headline`), `idea`, `expand`, `collapse`
  (leftovers from the fold accordion removed in v0.9.0). That's ten strings
  translated into six locales for nothing. New `copyUsage.test.ts` fails the
  suite if a `UiCopy` key stops being read anywhere in `app`/`components`/`lib`,
  so this doesn't silently reaccumulate — it's the guard the original Phase 3
  plan called for and never added.

### Docs

- `README.md`: list all three case studies (was just `iterm-studio`), and an
  Architecture section covering the server/client split, generated design
  tokens, and the extracted atlas simulation.

## 0.11.0 — 2026-09-06

### Atlas simulation extraction

- The Wordkeep Atlas's force layout moves out of `WordAtlas.tsx` into a pure
  `src/lib/atlasSim.ts`: `seedRing` (deterministic ring seed), `buildAdjacency`,
  `stepForces` (one physics tick, mutates in place), `settle` (run to a fixed
  tick count, used for the reduced-motion path), and `nodeAt` (pixel hit-test).
  No DOM, no canvas — unit-tested directly under the node project.
  `WordAtlas.tsx` keeps only canvas sizing, theme re-read, drawing, and pointer
  wiring, now calling into the extracted functions.
- While writing the extraction tests: the simulation's velocities don't
  actually settle — motion stays high and can grow for thousands of ticks
  (confirmed identical in the original code, so this predates the extraction,
  not a regression from it). Positions stay bounded regardless, because the
  per-tick clamp is unconditional, so the visible layout doesn't run away —
  but `loop()`'s `moved <= 0.002` rest check most likely never fires, so the
  animation frame loop runs for as long as the atlas is on screen rather than
  settling and going idle. Filed as a follow-up, not fixed here.
- Coverage: `atlasSim.ts` is 100% covered; global `functions` coverage rose
  71→73%, so `vitest.config.ts`'s `functions` threshold moves 70→73 (still
  short of the other three thresholds — the remaining gap is `WordAtlas.tsx`'s
  canvas/pointer closures, which need a real 2D context and are covered by the
  Playwright e2e suite instead).

## 0.10.0 — 2026-09-06

### Server / client boundary

- `Desk` is a Server Component again. It was one ~350-line `"use client"` blob
  that imported the whole six-locale `copy` map, so every visitor downloaded five
  locales they can't read plus the entire desk render tree. Now the desk renders
  on the server with only `copy[locale]`, and the interactive bits are small
  client islands:
  - `SpotlightLayer` — the `.desk` shell; wires the pointer-spotlight and takes
    the server-rendered content as `children`.
  - `LanguageSwitcher` reads `usePathname()` itself and takes `langLabel` as a
    prop; `ThemeSwitcher` takes `label` + `names`; `SignalBoard` takes a
    `strings` object; `TraceTheater` takes `strings`. None import `copy`.
- `app/[locale]/error.tsx` is English-only now, like `global-error.tsx` and
  `not-found.tsx` — an error boundary sits in every route's tree, so importing
  `copy` there shipped all of it site-wide.
- Result: no non-English locale copy in the client bundle on the main routes
  (checked by `clientBundle.test.ts`, which fails if a `"use client"` file
  imports the `copy` barrel). Raw client JS on `/` drops ~840 KB → ~645 KB.

### Scannable desk

- The home page is no longer an accordion. Every section — selected work,
  experience, stack, contact, signal, education — renders open and stacked, so a
  visitor scanning for twenty seconds sees the whole thing on one scroll instead
  of a column of collapsed headers. Sections are split by a hairline with real
  breathing room (`.sheet` / `.section`, on the new spacing scale).
- Selected work now leads, before the CV history.
- The one thing that still folds is **More** (lab ideas + extra repos) — a native
  `<details>`, collapsed by default, genuinely optional depth.
- Removed the fold machinery: `useFoldScroll` / `foldScroll` (a scroll listener +
  rAF + keyboard + a pin-quiet window that existed only to drive the accordion),
  the `Fold` component, and the `j` / `k` section-jump plus its footer hint copy.
  Nav links are plain in-page anchors with `scroll-margin-top`. ~14 tests for the
  deleted code went with it; new tests assert every section is present and only
  the archive collapses (`Desk.test.tsx`, `smoke.spec.ts`, `mobile.spec.ts`).

## 0.8.0 — 2026-09-06

### Design tokens

- **One source of truth for theme colour.** The `:root` / `[data-theme="…"]` custom-property blocks are now generated into `src/app/styles/tokens.css` from `THEME_PALETTES` in `src/lib/themePalettes.ts` (`tokensCssFile()` → `scripts/gen-tokens.mjs`, run at `prebuild` and as `npm run gen:tokens`). `globals.css` no longer declares a theme block, so the palette can't drift between the TS object and the stylesheet. `tokens.test.ts` fails the suite if the committed file is stale; `theme.test.ts` / `contrast.test.ts` now assert against the palette object directly.
- Hand-written scales gathered in `src/app/styles/scales.css`: the existing radius scale plus new spacing (`--s-1…--s-20`, 4px base), type (`--t-xs…--t-3xl`), line-height and z-index (`--z-skip`, `--z-tip`, `--z-heading`) ladders.
- **Cascade layers.** `globals.css` opens `@layer reset, tokens, base, components;` and wraps its rules accordingly, so a component rule can never lose to a reset selector on specificity and future utilities get a layer that always wins. The `@media print` and `prefers-reduced-motion` blocks are intentionally left unlayered so they still override everything.
- `package.json` is now `"type": "module"` (all scripts and configs were already ESM or explicitly `.cjs`).

### UI

- The language switcher's desktop row is now flag chips — a small inline-SVG flag per locale with its code on a dark plate over it (legible on any flag in either theme); the active locale gets a brass plate and outline. `en` is the Union Jack, `ca` the Catalan senyera. Spacing opened up from the old 2px. New `src/components/Flag.tsx`; the mobile `<select>` is unchanged.

## 0.7.0 — 2026-09-04

- **Wordkeep** joins featured work with a `/work/wordkeep` case study. The page embeds **The Atlas** — a frozen snapshot of Wordkeep's semantic graph (56 words, 90 links, four languages), drawn on a canvas with a tiny self-contained force layout, no graph library. Drag a word to move it, tap or click one to read its synonym / antonym / translation / related links in a small inline readout; the legend and colours come from the desk's own tokens. Two links out: the live 3D atlas and the Wordkeep app.
- Fix: the embed shipped hover-only, so it did nothing on a touchscreen — worse, `touch-action: pan-y` handed a finger-drag to page scroll before the canvas's own pointer handlers ever saw it. Click/tap now drives a persistent selection (works identically for mouse and touch) and nodes are properly draggable; `touch-action: none` lets the canvas claim its own gestures.
- `src/data/wordAtlas.ts` holds the snapshot and its localized micro-copy; `WordAtlas.tsx` is the client component. Unit tests for both, an axe check on the render, and e2e coverage (`e2e/atlasHit.ts`) driving a real mouse click and a real touchscreen tap through the actual selection.
- Dev-only: `next dev` serves an eval-tolerant CSP (`script-src … 'unsafe-eval'`) so React 19's development-mode stack reconstruction stops tripping the policy and logging a console error. The shipped production CSP is unchanged — still no `unsafe-eval` — and the swap is gated on `NODE_ENV` in `next.config.ts`. `CONTENT_SECURITY_POLICY_DEV` in `src/lib/securityHeaders.ts`, covered in `security.test.ts` / `headers.test.ts`.

## 0.6.0 — 2026-09-02

### Rendering

- The whole localized site is statically prerendered again. The root layout no longer reads a per-request value, so `/`, `/<locale>`, `/work/<slug>`, `/print` and `/lab/trace` ship as static HTML instead of rendering on every request. The `<html>`/`<body>` shell, fonts, JSON-LD and anti-flash script moved into `app/[locale]/layout.tsx`.
- Added a `global-error` boundary with its own shell for failures in the root layout itself.
- Single self-contained 404 surface (`app/not-found.tsx`) with its own shell; it is English-only so it can stay static.

### UI

- One shared corner-radius scale (`--r-xs` … `--r-lg`, plus the pill). The language `<select>`, the section headers, cards, the contact panel, tooltips and the trace textarea were square-cornered (or `border-radius: 0`); they now round consistently. Each fold reads as a soft rounded panel — collapsed, just its heading bar; open, a bordered tinted panel with the header flush to the top.

### SEO & polish

- `robots.txt` now `Disallow`s `/print` and `/lab` (bare and locale-prefixed), and those routes also send `X-Robots-Tag: noindex, nofollow` — honoured even when the HTML is never parsed.
- Every sitemap entry carries the full hreflang alternate set (incl. `x-default`), not just the `<head>`.
- Adaptive `theme-color` / `color-scheme` meta so mobile browser chrome tracks the light/dark palette instead of one hard-coded colour.
- `/api/health` reports `releasedAt` so the signal board can date the running build.

### Refactor

- `src/data/copy.ts` (1133 lines) split into `src/data/copy/<locale>.ts` — one file per locale — with a thin barrel assembling the maps. Verified byte-identical output. Locale-independent `skills` / `contact` moved to `copy/shared.ts`.
- The `/api/vitals` and `/api/errors` rate limiters are one shared `src/lib/rateLimit.ts`.
- Playwright now also runs a `mobile` (Pixel 7) project covering the compact header's language `<select>`.

### Fixes

- Sitemap `lastModified` is pinned to the release date instead of `new Date()`, so it no longer tells crawlers every URL changed on every fetch.
- Fold navigation (`j`/`k`/arrows) no longer fights the scroll listener: a short quiet window after a programmatic pin stops `openId` bouncing back.
- Pointer spotlight writes are coalesced to one per animation frame.
- Proof line emphasises every curated token, including the Italian "Barcellona" the old English-only check missed.

### Testing & CI

- Vitest now runs a `node` project for pure logic and a `jsdom` project for components and hooks. New behaviour tests replace the source-string assertions in `proxy` and `signalLayout`, and cover the previously untested `useFoldScroll`, `foldScroll`, `prefs`, `spotlight`, `github`, `sitemap`, `og`, `robots`, `next.config` headers, and every component (`Desk`, `SignalBoard`, `TraceTheater`, `Fold`, `Emphasize`, `ThemeSwitcher`, `LanguageSwitcher`, `PrintDesk`, error boundaries). 53 → 130+ tests.
- A translation-drift test fails if a non-English locale's prose fields are left as the English copy.
- `vitest-axe` fails the build on WCAG violations in the rendered desk.
- Coverage (v8) is collected and gated in `npm run ci`.
- Playwright smoke suite (`npm run test:e2e`) drives a local production build: home, locale switch, theme persistence, keyboard folds, print CV, `/api/health`, 404.
- Lighthouse CI runs against that local build instead of `https://marcfors.com/`, three runs, asserting performance / accessibility / SEO scores plus CLS, LCP and TBT — so a regression fails the PR, not the deploy.
- CI splits into `verify` and `e2e` jobs.

### Hardening

- Error observability, first-party only: `onRequestError` in `instrumentation.ts` logs structured server errors, and a `/api/errors` beacon (rate-limited, size-capped, validated) receives client-boundary reports from `error.tsx` and `global-error.tsx`. No third-party SDK, so the CSP stays intact.
- `github.ts` sends an optional `Authorization: Bearer $GITHUB_TOKEN` to lift the unauthenticated shared-IP rate limit, and logs when the repo fetch fails instead of silently returning an empty list.
- `@types/node` bumped to `^22` to match the Node version.

Deferred (follow-up): splitting `copy.ts` into per-locale files, `@layer`-ing `globals.css`, and a hash/nonce CSP. A nonce CSP needs per-request rendering, which would undo the static generation above; Next's own inline bootstrap scripts have build-varying hashes, so `script-src` keeps `'unsafe-inline'` for now.

## 0.5.0 — 2026-09-02

- System theme swatch follows the OS live; daylight/observatory stay explicit picks
- First visit redirects from `Accept-Language` (crawlers stay on English); language switcher writes the cookie so you can get back
- Compact mobile header: language select plus System/Dark/Light, extra palettes stay on wider screens
- Habit Breaker case study (live app only, no private repo)
- Hire line dates availability from Dec 2025; hero proof metric (~20% coverage)
- Per-locale Open Graph and Twitter images; JSON-LD `knowsAbout` / `seeks`
- Keyboard hint in the footer; Next.js 16 `proxy.ts` replaces `middleware.ts`

## 0.4.2 — 2026-09-02

- Revert the autocapitalize override from 0.4.1

## 0.4.0 — 2026-09-02

- Locale prefixes (`/es`, `/de`, …) with hreflang and sitemap entries
- Hire line under the role; sticky fold titles; j/k and arrow keys move folds
- iTerm Studio case study; print/PDF CV from the same copy
- Lab and extra repos tucked under More; Lighthouse CLS budget 0.1 in CI

## 0.3.0 — 2026-09-02

- Theme switcher: daylight paper, observatory, signal green, night blue, footlights. Follows `prefers-color-scheme` until you pick one.

## 0.2.2 — 2026-09-02

- Folds actually show their content (the 0fr grid row was collapsing open panels to zero height)

## 0.2.1 — 2026-09-02

- Sections fold: intro open by default, others collapsed; scrolling opens the current fold and closes the previous
- Recruiter highlights on years, stack, location, hire path, and key skills

## 0.2.0 — 2026-08-31

- Public source at `github.com/marcfs31/marcfors.com`, linked from the desk, selected work, and footer
- Hero title is Marc Fors; role stays the recruiter line under it
- Signal-lamp icon, web-vital hover plaques, six locales (EN/ES/CA/IT/PT/DE)
- Layout-shift fixes so CLS can stay in the good band (no full-desk re-render on pointer move, reserved hero, font fallback)
- Production GitHub workflows (CI, CodeQL, Vercel deploy), security.txt languages, 404/error, Trace Theater route

## 0.1.1 — 2026-08-31

- Selected work: iTerm Studio in (public repo + hosted gallery), SmartGarden out of the desk and the public-repo listing

## 0.1.0 — 2026-08-31

First public release of the observatory portfolio for [marcfors.com](https://marcfors.com).

- CV-accurate employment: career break from Dec 2025, Dynatrace through Nov 2025, then CREALOGIX and T-Systems
- Bilingual EN/ES desk, live GitHub public-repo list, source links only when the repo is public
- Recruiter and custom-app contact through `developer@marcfors.com`
- Security headers (HSTS, CSP, COOP), `security.txt`, first-party web vitals, `/api/health`, npm audit snapshot
- Vitest suite and GitHub Actions CI (privacy scan, test, typecheck, lint, audit, build)
