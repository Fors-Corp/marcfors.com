#!/usr/bin/env node
// Builds the public design-system style guide for GitHub Pages.
//
// Output: `ds-site/` — index.html plus a copy of the site's real stylesheets,
// so every specimen (swatches, type scale, buttons, cards, badges, chips) is
// drawn by the same CSS that ships on marcfors.com. Specimens are generated
// from whatever tokens tokens.css / scales.css define, and the prose is
// docs/design-system.md rendered as-is, so the page follows main without edits.
//
// Usage: node scripts/build-design-system-site.mjs [outDir]
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(root, process.argv[2] ?? "ds-site");
const REPO = "https://github.com/Fors-Corp/marcfors.com";

const read = (file) => readFileSync(path.join(root, file), "utf8");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const tokensCss = read("src/app/styles/tokens.css");
const scalesCss = read("src/app/styles/scales.css");

/** `--name: value;` pairs from a CSS source whose name starts with `prefix`. */
export function customProps(css, prefix) {
  const seen = new Map();
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    if (m[1].startsWith(prefix) && !seen.has(m[1])) seen.set(m[1], m[2].trim());
  }
  return [...seen].map(([name, value]) => ({ name, value }));
}

/** Theme names in the order tokens.css declares them. */
export function themes(css) {
  return [...new Set([...css.matchAll(/\[data-theme="([\w-]+)"\]/g)].map((m) => m[1]))];
}

/** Markdown → HTML, with repo-relative links pointed at GitHub. */
export function renderDoc(markdown) {
  const html = micromark(markdown, { extensions: [gfm()], htmlExtensions: [gfmHtml()] });
  return html.replace(/href="(?!https?:|#|mailto:)([^"]+)"/g, (_, href) => {
    const clean = href.replace(/^\.\.?\//, "");
    const resolved = clean.startsWith("docs/") || clean.startsWith("src/") ? clean : `docs/${clean}`;
    return `href="${REPO}/blob/main/${resolved}"`;
  });
}

function colourSection() {
  // Only colour props from the first (default) block: names are the same in every theme.
  const firstBlock = tokensCss.slice(0, tokensCss.indexOf("}"));
  const colours = customProps(firstBlock, "--");
  if (!colours.length) return "";
  const swatches = colours
    .map(
      ({ name }) => `<figure class="ds-swatch">
        <span style="background: var(${esc(name)})"></span>
        <figcaption><code>${esc(name)}</code></figcaption>
      </figure>`,
    )
    .join("\n");
  return `<section class="ds-section"><h2>Colour</h2>
    <p class="ds-note">Switch theme above; every swatch is the live token.</p>
    <div class="ds-swatches">${swatches}</div></section>`;
}

function typeSection() {
  const sizes = customProps(scalesCss, "--t-");
  if (!sizes.length) return "";
  const rows = sizes
    .map(
      ({ name, value }) => `<div class="ds-row">
        <code>${esc(name)}</code><span class="ds-meta">${esc(value)}</span>
        <span style="font-size: var(${esc(name)})">Semantic Atlas, night cartography</span>
      </div>`,
    )
    .join("\n");
  return `<section class="ds-section"><h2>Type scale</h2>
    <div class="ds-row"><code>--serif</code><span class="ds-meta">display</span>
      <span style="font-family: var(--serif); font-size: 28px">Marc Fors</span></div>
    <div class="ds-row"><code>--mono</code><span class="ds-meta">UI</span>
      <span style="font-family: var(--mono); font-size: 15px">Builds products with LLM agents</span></div>
    ${rows}</section>`;
}

function scaleSection(title, prefix, render) {
  const items = customProps(scalesCss, prefix);
  if (!items.length) return "";
  return `<section class="ds-section"><h2>${esc(title)}</h2>
    <div class="ds-scale">${items.map(render).join("\n")}</div></section>`;
}

const radius = ({ name, value }) =>
  `<figure class="ds-chipbox"><span class="ds-radius" style="border-radius: var(${esc(name)})"></span>
    <figcaption><code>${esc(name)}</code> ${esc(value)}</figcaption></figure>`;
const spacing = ({ name, value }) =>
  `<figure class="ds-chipbox"><span class="ds-space" style="width: var(${esc(name)})"></span>
    <figcaption><code>${esc(name)}</code> ${esc(value)}</figcaption></figure>`;
const motion = ({ name, value }) =>
  `<figure class="ds-chipbox"><span class="ds-motion" style="transition-duration: var(${esc(name)})"></span>
    <figcaption><code>${esc(name)}</code> ${esc(value)}</figcaption></figure>`;

// Component specimens use the production class names, so they are drawn by
// the production CSS. Markup mirrors src/components/Desk.tsx.
const components = `<section class="ds-section"><h2>Components</h2>
  <div><p class="kicker"><span class="signal-pip"></span>Kicker</p></div>
  <div><p class="path-label">Path label</p></div>
  <h3 class="ds-h3">Buttons</h3>
  <div class="ds-inline">
    <a class="cta" href="#components">Primary</a>
    <a class="cta ghost" href="#components">Secondary</a>
    <a class="back-link" href="#components"><span class="btn-arrow" data-dir="in" aria-hidden="true">→</span>Back</a>
  </div>
  <h3 class="ds-h3">Card, badges, chips, card actions</h3>
  <div class="grid-cards">
    <article class="card project-card">
      <div class="card-status"><span class="badge live">Live</span><span class="badge private">Private</span></div>
      <h3>Project title</h3>
      <p>A short blurb in sentence case. Badges and chips stay short and uppercase; sentences never do.</p>
      <ul class="chips" aria-label="Stack"><li class="chip">Next.js 16</li><li class="chip">React 19</li><li class="chip hit">TypeScript</li></ul>
      <div class="links">
        <a class="primary" href="#components">View live <span class="btn-arrow" data-dir="out" aria-hidden="true">↗</span></a>
        <a href="#components">Case study <span class="btn-arrow" data-dir="in" aria-hidden="true">→</span></a>
      </div>
    </article>
    <article class="card">
      <div class="card-status"><span class="badge">Public</span></div>
      <h3>Plain card</h3>
      <p>Panel fill, hairline border, 14px radius. Hover tints the border; no glow.</p>
      <span class="hud-pill">HUD pill</span>
    </article>
  </div>
</section>`;

const themeNames = themes(tokensCss);
const picker = themeNames
  .map((t, i) => `<button type="button" data-set-theme="${esc(t)}" aria-pressed="${i === 0}">${esc(t)}</button>`)
  .join("");

// The page has its own h1; drop the doc's title line.
const doc = renderDoc(read("docs/design-system.md").replace(/^# .*\n/, ""));

const html = `<!doctype html>
<html lang="en" data-theme="${esc(themeNames[0] ?? "dark")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design system · marcfors.com</title>
<meta name="description" content="The Semantic Atlas design system behind marcfors.com: tokens, components and rules.">
<link rel="stylesheet" href="globals.css">
<link rel="stylesheet" href="ds.css">
</head>
<body>
<div class="wrap">
  <a class="skip" href="#main">Skip to content</a>
  <header class="ds-top">
    <a class="brand" href="https://marcfors.com">marcfors.com</a>
    <nav class="ds-themes" aria-label="Theme">${picker}</nav>
  </header>
  <main id="main" tabindex="-1">
    <p class="kicker"><span class="signal-pip"></span>Design system</p>
    <h1 class="ds-title">Semantic Atlas</h1>
    <p class="lede">Tokens, components and rules for <a href="https://marcfors.com">marcfors.com</a>, drawn with the site's own CSS. Source: <a href="${REPO}/blob/main/docs/design-system.md">docs/design-system.md</a>.</p>
    ${colourSection()}
    ${typeSection()}
    ${scaleSection("Radius", "--r-", radius)}
    ${scaleSection("Spacing", "--s-", spacing)}
    ${scaleSection("Motion", "--dur-", motion)}
    <div id="components">${components}</div>
    <article class="ds-section ds-doc">${doc}</article>
  </main>
  <footer>Built from <a href="${REPO}">Fors-Corp/marcfors.com</a> main.</footer>
</div>
<script>
  for (const b of document.querySelectorAll("[data-set-theme]")) {
    b.addEventListener("click", () => {
      document.documentElement.dataset.theme = b.dataset.setTheme;
      for (const o of document.querySelectorAll("[data-set-theme]")) o.setAttribute("aria-pressed", String(o === b));
    });
  }
</script>
</body>
</html>
`;

const ds = `/* Style-guide layout only; every colour and size comes from the site's tokens. */
.ds-top { display: flex; justify-content: space-between; align-items: center; gap: var(--s-4); flex-wrap: wrap; padding: var(--s-4) 0; }
.ds-themes { display: flex; gap: var(--s-2); flex-wrap: wrap; }
.ds-themes button { min-height: 44px; padding: 0 var(--s-4); border: 1px solid var(--line); border-radius: var(--r-pill); background: transparent; color: var(--paper-dim); font: inherit; font-size: var(--t-sm); cursor: pointer; text-transform: capitalize; }
.ds-themes button[aria-pressed="true"] { border-color: var(--brass); color: var(--paper); }
.ds-title { font-family: var(--serif); margin: var(--s-2) 0; }
.ds-section { margin: var(--s-12) 0; }
.ds-h3 { font-family: var(--serif); font-weight: 500; margin: var(--s-6) 0 var(--s-3); }
.ds-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--s-3); }
.ds-swatch { margin: 0; }
.ds-swatch span { display: block; height: 64px; border: 1px solid var(--line); border-radius: var(--r-sm); }
.ds-swatch figcaption, .ds-chipbox figcaption { margin-top: var(--s-1); color: var(--paper-dim); font-size: var(--t-sm); }
.ds-row { display: grid; grid-template-columns: 120px 64px 1fr; align-items: baseline; gap: var(--s-3); padding: var(--s-2) 0; border-bottom: 1px solid var(--line); }
.ds-meta { color: var(--muted); font-size: var(--t-sm); }
.ds-scale { display: flex; flex-wrap: wrap; gap: var(--s-4); }
.ds-chipbox { margin: 0; min-width: 110px; }
.ds-radius { display: block; width: 72px; height: 48px; background: var(--panel); border: 1px solid var(--brass); }
.ds-space { display: block; height: 16px; background: var(--brass); }
.ds-motion { display: block; width: 72px; height: 8px; background: var(--line); border-radius: var(--r-pill); transition-property: background-color; }
.ds-chipbox:hover .ds-motion { background: var(--brass); }
.ds-inline { display: flex; flex-wrap: wrap; gap: var(--s-3); align-items: center; }
.chips { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: var(--s-2); }
.ds-doc { max-width: 80ch; line-height: 1.6; }
.ds-doc h2 { margin-top: var(--s-10); }
.ds-doc table { width: 100%; border-collapse: collapse; margin: var(--s-4) 0; font-size: var(--t-ui); display: block; overflow-x: auto; }
.ds-doc th, .ds-doc td { text-align: left; padding: var(--s-2); border-bottom: 1px solid var(--line); vertical-align: top; }
.ds-doc th { color: var(--paper-dim); }
.ds-doc td code { white-space: nowrap; }
.ds-note { color: var(--paper-dim); margin: 0 0 var(--s-4); }
.ds-doc code { font-size: 0.9em; color: var(--paper); background: color-mix(in srgb, var(--line) 60%, transparent); padding: 1px 4px; border-radius: var(--r-2xs); }
.ds-doc blockquote { margin: var(--s-4) 0; padding-left: var(--s-4); border-left: 2px solid var(--brass); color: var(--paper-dim); }
@media (max-width: 640px) { .ds-row { grid-template-columns: 1fr; } }
`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(root, "src/app/globals.css"), path.join(out, "globals.css"));
cpSync(path.join(root, "src/app/styles"), path.join(out, "styles"), { recursive: true });
writeFileSync(path.join(out, "ds.css"), ds);
writeFileSync(path.join(out, "index.html"), html);
writeFileSync(path.join(out, ".nojekyll"), "");
console.log(`design-system site → ${path.relative(root, out)}/`);
