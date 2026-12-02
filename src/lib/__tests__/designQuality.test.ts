import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "../../app/globals.css"), "utf8");
const shell = readFileSync(path.resolve(__dirname, "../../components/DeskShell.tsx"), "utf8");

// First top-level rule body for an exact selector, e.g. ".badge".
function rule(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^${escaped} \\{([^}]*)\\}`, "m").exec(css);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1];
}

// Guards for the Impeccable design audit (Dec 2026): readable small text, no
// all-caps sentences, and no glow/pulse/spotlight decoration.
describe("design quality", () => {
  it("never sets functional text below the 11px floor", () => {
    expect(css).not.toMatch(/font-size:\s*(?:[0-9]|10)px/);
    expect(rule(".badge")).toMatch(/font-size:\s*var\(--t-xs\)/);
  });

  it("keeps sentence-length lines out of uppercase", () => {
    for (const selector of [".seeking", ".meta-row", ".proof-line", ".atlas-pending", "footer"]) {
      expect(rule(selector), selector).not.toMatch(/text-transform:\s*uppercase/);
    }
    expect(rule(".atlas-count")).toMatch(/text-transform:\s*none/);
  });

  it("gives the tagline at least 1.3 line height", () => {
    const lineHeight = Number(/line-height:\s*([\d.]+)/.exec(rule(".tagline"))?.[1]);
    expect(lineHeight).toBeGreaterThanOrEqual(1.3);
  });

  it("uses no blurred coloured glow shadows", () => {
    // A blur radius on a box-shadow tinted with an accent token is a glow.
    const glows = [...css.matchAll(/box-shadow:[^;]*\d+px[^;]*var\(--(signal|brass|danger)\)[^;]*;/g)]
      .map((m) => m[0])
      .filter((decl) => !/inset 0 0 0 1px/.test(decl));
    expect(glows).toEqual([]);
  });

  it("has no pulsing status dot or pointer spotlight blob", () => {
    expect(css).not.toMatch(/pip-pulse/);
    expect(css).not.toMatch(/^\.spot \{/m);
    expect(shell).not.toMatch(/className="spot"/);
  });

  it("draws the backdrop graticule in the neutral line colour, not tinted accents", () => {
    const grid = rule(".grid");
    expect(grid).toMatch(/var\(--line\)/);
    expect(grid).not.toMatch(/--signal|--brass/);
  });
});
