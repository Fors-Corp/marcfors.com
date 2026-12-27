import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ASK_FULLSCREEN_QUERY } from "@/lib/askFabViewport";

const css = readFileSync(path.resolve(__dirname, "../../components/ask-widget.css"), "utf8");
const globals = readFileSync(path.resolve(__dirname, "../../app/globals.css"), "utf8");
const launcher = readFileSync(path.resolve(__dirname, "../../components/ask-launcher.css"), "utf8");
const layoutEnhancers = readFileSync(path.resolve(__dirname, "../../components/LayoutEnhancers.tsx"), "utf8");

function blockAfter(source: string, from: number): string {
  const start = source.indexOf("{", from);
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(start + 1, i);
  }
  throw new Error("unbalanced braces");
}

describe("ask widget layout", () => {
  it("scrolls inside the panel, on one row of samples, clear of the home indicator", () => {
    const thread = blockAfter(css, css.search(/\.ask-shell\.ask-shell-widget \.ask-thread \{/));
    expect(thread).toMatch(/overscroll-behavior:\s*contain/);
    const samples = blockAfter(css, css.search(/\.ask-shell\.ask-shell-widget \.ask-samples ul \{/));
    expect(samples).toMatch(/flex-wrap:\s*nowrap/);
    expect(samples).toMatch(/overflow-x:\s*auto/);
    const corner = launcher + css;
    expect(corner).toMatch(/--ask-bottom:\s*max\(0\.75rem,\s*env\(safe-area-inset-bottom/);
    expect(corner).toMatch(/--ask-bottom:\s*max\(0\.5rem,\s*env\(safe-area-inset-bottom/);
    expect(corner).not.toMatch(/--ask-bottom:\s*0\.75rem\s*;/);
    expect(corner).not.toMatch(/--ask-bottom:\s*0\.5rem\s*;/);
  });

  it("keeps the panel stylesheet out of the first document; only the launcher ships early", () => {
    expect(globals).not.toMatch(/\.ask-fab\s*\{/);
    // The first document gets the corner + launcher only (static launcher from first paint).
    expect(layoutEnhancers).toContain('import "./ask-launcher.css"');
    expect(launcher).not.toMatch(/\.ask-fab-panel|\.ask-shell/);
    expect(css).not.toMatch(/\.ask-fab\s*\{/);
  });

  it("fills a phone screen, opaque, and follows the visible height above the keyboard", () => {
    const at = css.indexOf(`@media ${ASK_FULLSCREEN_QUERY}`);
    expect(at, "same query as the inert switch").toBeGreaterThan(-1);
    const phone = blockAfter(css, at);
    const panel = blockAfter(phone, phone.search(/\.ask-fab-panel \{/));
    expect(panel).toMatch(/height:\s*var\(--ask-vv-height\)/);
    expect(panel).toMatch(/background:[^;]*var\(--ink\)/);
    expect(panel).toContain("safe-area-inset-top");
    // A page section's bottom margin once lifted the panel 72px off the corner.
    expect(blockAfter(css, css.search(/\.ask-fab-panel \{/))).toMatch(/margin:\s*0;/);
  });

  it("does not animate the floating panel with a blur filter", () => {
    const panel = blockAfter(css, css.search(/\.ask-fab-panel \{/));
    expect(panel).not.toMatch(/\banimation\s*:/);
    expect(panel).not.toMatch(/(?<!backdrop-)filter\s*:\s*blur/);
  });
});
