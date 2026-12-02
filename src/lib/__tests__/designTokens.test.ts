import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { THEME_PALETTES } from "@/lib/themePalettes";
import { fallbackSurface } from "@/lib/fallbackSurface";

// Guards the design system described in docs/design-system.md: token scales
// live in scales.css, and component stylesheets consume them instead of
// re-typing pixel values. Off-scale literals that exist today are allowed up
// to a baseline that may only go down.
const SRC = path.resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(path.join(SRC, rel), "utf8");
const scales = read("app/styles/scales.css");
const components = [
  read("app/globals.css"),
  read("components/ask-launcher.css"),
  read("components/ask-widget.css"),
].join("\n");

/** Every value of a declaration, e.g. values("z-index"). */
function values(prop: string, css = components): string[] {
  const re = new RegExp(`(?:^|[\\s;{])(?:${prop})\\s*:\\s*([^;}]+)`, "gm");
  return [...css.matchAll(re)].map((m) => m[1].trim());
}

/** Numeric suffix → value for one token family, read from scales.css. */
function scale(prefix: string): Map<string, string> {
  const re = new RegExp(`--${prefix}-([\\w-]+):\\s*([^;]+);`, "g");
  return new Map([...scales.matchAll(re)].map((m) => [m[1], m[2].trim()]));
}

const OFF_SCALE_BASELINE = {
  // Literal px font sizes that are not a --t-* step: atlas legend/readout/
  // snapshot labels (owned by the atlas work) and the print CV heading.
  fontSize: 3,
  // Literal px lengths in padding / margin / gap that are not a --s-* step
  // (1px hairlines, 10/14/18/28px legacy rhythm).
  spacing: 93,
};

describe("design tokens", () => {
  it("defines every scale the docs describe", () => {
    expect([...scale("s").keys()]).toEqual(["1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20"]);
    expect([...scale("t").keys()]).toEqual([
      "xs", "sm", "ui", "body-sm", "base", "md", "read", "lg", "title", "xl", "heading", "2xl", "3xl", "4xl",
    ]);
    expect([...scale("z").keys()]).toEqual([
      "backdrop", "base", "raised", "tip", "header", "rail", "skip", "menu", "fab",
    ]);
    expect([...scale("dur").keys()]).toEqual(["instant", "fast", "base", "slow"]);
    expect([...scale("elev").keys()]).toEqual(["menu", "popover", "float"]);
  });

  it("keeps the z-index ladder strictly increasing", () => {
    const rungs = [...scale("z").values()].map(Number);
    expect(rungs).toEqual([...rungs].sort((a, b) => a - b));
    expect(new Set(rungs).size).toBe(rungs.length);
  });

  it("routes every z-index through the ladder", () => {
    const decls = values("z-index");
    expect(decls.length).toBeGreaterThan(8);
    for (const v of decls) expect(v, `z-index: ${v}`).toMatch(/^var\(--z-[a-z]+\)$/);
  });

  it("never re-types a type-scale step as a pixel literal", () => {
    const steps = new Set(scale("t").values());
    const offenders = values("font-size").filter((v) => steps.has(v));
    expect(offenders).toEqual([]);
  });

  it("never re-types a spacing step as a pixel literal", () => {
    const steps = [...scale("s").values()].join("|");
    const onScale = new RegExp(`(?<![-\\w.])(?:${steps})(?![\\w.])`);
    const offenders = values("padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|gap|row-gap|column-gap").filter((v) =>
      onScale.test(v),
    );
    expect(offenders).toEqual([]);
  });

  it("does not grow the off-scale backlog", () => {
    const fontPx = values("font-size").filter((v) => /^\d+(?:\.\d+)?px$/.test(v));
    expect(fontPx.length).toBeLessThanOrEqual(OFF_SCALE_BASELINE.fontSize);

    const spacingPx = values("padding(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|gap|row-gap|column-gap").flatMap(
      (v) => v.match(/(?<![-\w.])\d+(?:\.\d+)?px/g) ?? [],
    );
    expect(spacingPx.length).toBeLessThanOrEqual(OFF_SCALE_BASELINE.spacing);
  });

  it("times every transition with a duration token", () => {
    for (const v of values("transition")) {
      expect(v, `transition: ${v}`).not.toMatch(/(?<![\w-])\d*\.?\d+m?s\b/);
    }
  });

  it("keeps raw shadow colours inside the elevation tokens", () => {
    for (const v of values("box-shadow")) {
      expect(v, `box-shadow: ${v}`).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    }
  });
});

describe("retired signal-desk palette", () => {
  // Cream, brass and sage from the old ink/brass/paper desk. They survived in
  // the 404, the global error page and the share card after the atlas redesign.
  const RETIRED = ["#efe6d2", "#d4b07a", "#c9bba0", "#7dcf9a"];

  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) return name === "__tests__" ? [] : walk(full);
      return /\.(tsx?|css)$/.test(name) ? [full] : [];
    });
  }

  it("does not appear anywhere in source", () => {
    const hits = walk(SRC).flatMap((file) => {
      const text = readFileSync(file, "utf8").toLowerCase();
      return RETIRED.filter((hex) => text.includes(hex)).map((hex) => `${path.relative(SRC, file)}: ${hex}`);
    });
    expect(hits).toEqual([]);
  });

  it("styles the fallback pages from the atlas palette", () => {
    const dark = THEME_PALETTES.dark;
    expect(fallbackSurface.body.background).toBe(dark.bg);
    expect(fallbackSurface.body.color).toBe(dark.fg);
    expect(fallbackSurface.label.color).toBe(dark.accent);
    expect(fallbackSurface.lede.color).toBe(dark.fgDim);
    expect(fallbackSurface.action.border).toContain(dark.accent);
  });
});
