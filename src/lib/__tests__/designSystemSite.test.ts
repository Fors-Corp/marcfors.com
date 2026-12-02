import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../../..");
let out = "";
let html = "";

beforeAll(() => {
  out = mkdtempSync(path.join(os.tmpdir(), "ds-site-"));
  execFileSync(process.execPath, [path.join(root, "scripts/build-design-system-site.mjs"), out], { cwd: root });
  html = readFileSync(path.join(out, "index.html"), "utf8");
});

// The GitHub Pages style guide (.github/workflows/design-system-pages.yml).
describe("design system site", () => {
  it("ships the real stylesheets next to the page", () => {
    expect(readdirSync(out).sort()).toEqual([".nojekyll", "ds.css", "globals.css", "index.html", "styles"]);
    expect(readFileSync(path.join(out, "globals.css"), "utf8")).toBe(
      readFileSync(path.join(root, "src/app/globals.css"), "utf8"),
    );
    expect(readdirSync(path.join(out, "styles"))).toEqual(expect.arrayContaining(["tokens.css", "scales.css"]));
  });

  it("renders the doc once under a single h1, with a theme picker for every palette", () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("<table>");
    for (const theme of ["dark", "light", "green", "blue", "red"]) {
      expect(html).toContain(`data-set-theme="${theme}"`);
    }
  });

  it("draws specimens from the token files, not hardcoded values", () => {
    expect(html).toContain("background: var(--brass)");
    expect(html).toContain("font-size: var(--t-xs)");
    expect(html).toMatch(/class="cta"/);
    expect(html).toMatch(/class="badge live"/);
  });

  it("makes no third-party requests and links nothing private", () => {
    const urls = [...html.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map((m) => new URL(m[1]).host);
    for (const host of urls) expect(["marcfors.com", "github.com", "fors-corp.github.io"]).toContain(host);
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/gmail\.com/i);
  });
});
