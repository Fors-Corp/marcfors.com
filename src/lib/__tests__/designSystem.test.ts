import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const css = read("src/app/globals.css");
const scales = read("src/app/styles/scales.css");
const doc = read("docs/design-system.md");

// Font sizes with the selector line they belong to. Atlas rules and the print
// CV are the only places allowed a literal px size (see designTokens.test.ts).
function fontSizes(): { selector: string; value: string; exempt: boolean }[] {
  const out: { selector: string; value: string; exempt: boolean }[] = [];
  let selector = "";
  let depth = 0;
  let printDepth = -1;
  for (const line of css.split("\n")) {
    if (/@media print/.test(line)) printDepth = depth;
    if (line.includes("{")) selector = line.trim();
    const match = /font-size:\s*([^;]+);/.exec(line);
    if (match) out.push({ selector, value: match[1].trim(), exempt: printDepth >= 0 || /atlas|print-cv/.test(selector) });
    depth += (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
    if (printDepth >= 0 && depth <= printDepth) printDepth = -1;
  }
  return out;
}

const typeSteps = [...scales.matchAll(/(--t-[\w-]+):\s*([^;]+);/g)].map((m) => ({ name: m[1], px: Number.parseFloat(m[2]) }));

describe("design system", () => {
  it("routes every fixed font-size outside the atlas through a --t-* token", () => {
    const literals = fontSizes().filter((d) => !d.exempt && /^\d+(\.\d+)?px$/.test(d.value));
    expect(literals.map((d) => `${d.selector} → ${d.value}`)).toEqual([]);
  });

  it("only uses type tokens that scales.css defines", () => {
    const defined = new Set(typeSteps.map((t) => t.name));
    const used = [...css.matchAll(/var\((--t-[\w-]+)\)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(40);
    for (const name of used) expect(defined.has(name), name).toBe(true);
  });

  it("keeps the type scale ascending from the 11px floor", () => {
    expect(typeSteps[0].px).toBe(11);
    for (let i = 1; i < typeSteps.length; i++) expect(typeSteps[i].px).toBeGreaterThan(typeSteps[i - 1].px);
  });

  it("documents every scale token in docs/design-system.md", () => {
    const all = [...scales.matchAll(/(--[\w-]+):/g)].map((m) => m[1]);
    expect(all.length).toBeGreaterThan(40);
    for (const name of all) expect(doc, name).toContain(`\`${name}\``);
  });

  it("documents every colour token the palettes emit", () => {
    for (const name of ["--ink", "--bg2", "--panel", "--line", "--paper", "--paper-dim", "--muted", "--brass", "--brass-ink", "--signal", "--danger", "--spot", "--glow"]) {
      expect(doc, name).toContain(`\`${name}\``);
    }
  });
});
