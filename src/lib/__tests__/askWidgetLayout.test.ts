import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "../../components/ask-widget.css"), "utf8");
const globals = readFileSync(path.resolve(__dirname, "../../app/globals.css"), "utf8");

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
    expect(css).toMatch(/--ask-bottom:\s*max\(0\.75rem,\s*env\(safe-area-inset-bottom/);
    expect(css).toMatch(/--ask-bottom:\s*max\(0\.5rem,\s*env\(safe-area-inset-bottom/);
    expect(css).not.toMatch(/--ask-bottom:\s*0\.75rem\s*;/);
    expect(css).not.toMatch(/--ask-bottom:\s*0\.5rem\s*;/);
  });

  it("keeps the floating widget stylesheet out of the first document", () => {
    expect(globals).not.toMatch(/\.ask-fab\s*\{/);
  });

  it("does not animate the floating panel with a blur filter", () => {
    const panel = blockAfter(css, css.search(/\.ask-fab-panel \{/));
    expect(panel).not.toMatch(/\banimation\s*:/);
    expect(panel).not.toMatch(/(?<!backdrop-)filter\s*:\s*blur/);
  });
});
