import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FontEnhancer } from "@/components/FontEnhancer";

describe("FontEnhancer", () => {
  beforeEach(() => {
    for (const el of [document.documentElement, document.body]) {
      el.style.removeProperty("--serif");
      el.style.removeProperty("--mono");
    }
  });
  afterEach(() => {
    for (const el of [document.documentElement, document.body]) {
      el.style.removeProperty("--serif");
      el.style.removeProperty("--mono");
    }
  });

  it("swaps root and body font variables on mount", () => {
    render(<FontEnhancer />);
    expect(document.documentElement.style.getPropertyValue("--serif")).toContain("--font-serif-loaded");
    expect(document.body.style.getPropertyValue("--mono")).toContain("--font-mono-loaded");
  });
});
