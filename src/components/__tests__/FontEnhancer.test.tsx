import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { FontEnhancer } from "@/components/FontEnhancer";
import { DEFER_POST_LOAD_DELAY_MS } from "@/components/DeferredMount";

describe("FontEnhancer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    for (const el of [document.documentElement, document.body]) {
      el.style.removeProperty("--serif");
      el.style.removeProperty("--mono");
    }
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    for (const el of [document.documentElement, document.body]) {
      el.style.removeProperty("--serif");
      el.style.removeProperty("--mono");
    }
  });

  it("swaps root and body font variables after the deferred post-load delay + idle", () => {
    const idleCbs: Array<() => void> = [];
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => {
      idleCbs.push(cb);
      return 1;
    });
    vi.stubGlobal("cancelIdleCallback", () => {});
    Object.defineProperty(document, "readyState", { configurable: true, value: "complete" });

    render(<FontEnhancer />);
    expect(document.documentElement.style.getPropertyValue("--serif")).toBe("");
    expect(idleCbs).toHaveLength(0);

    vi.advanceTimersByTime(DEFER_POST_LOAD_DELAY_MS);
    expect(idleCbs).toHaveLength(1);
    idleCbs[0]!();
    expect(document.documentElement.style.getPropertyValue("--serif")).toContain("--font-serif-loaded");
    expect(document.body.style.getPropertyValue("--mono")).toContain("--font-mono-loaded");
  });
});
