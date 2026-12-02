import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { WordAtlas } from "@/components/WordAtlas";
import { WORD_ATLAS } from "@/data/wordAtlas";
import { settledAtlasLayout } from "@/lib/atlasLayout";
import { settle } from "@/lib/atlasSim";

vi.mock("@/lib/atlasSim", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/atlasSim")>();
  return { ...actual, settle: vi.fn(actual.settle) };
});

let restore: () => void = () => {};
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  // A no-op 2D context so the effect runs past its jsdom guard.
  const proto = HTMLCanvasElement.prototype as unknown as {
    getContext: () => CanvasRenderingContext2D | null;
  };
  const original = proto.getContext;
  proto.getContext = () =>
    new Proxy({} as CanvasRenderingContext2D, {
      get: () => () => undefined,
      set: () => true,
    });
  restore = () => {
    proto.getContext = original;
  };
  vi.mocked(settle).mockClear();
});
afterEach(() => {
  restore();
  vi.unstubAllGlobals();
});

describe("WordAtlas layout", () => {
  it("starts from a build-time layout without settling on the main thread", () => {
    const layout = settledAtlasLayout();
    vi.mocked(settle).mockClear();
    render(<WordAtlas locale="en" layout={layout} />);
    expect(settle).not.toHaveBeenCalled();

    // Keyboard order follows the given positions: Home picks the top-left word.
    const canvas = screen.getByRole("application");
    fireEvent.keyDown(canvas, { key: "Home" });
    const top = layout
      .map((p, i) => ({ ...p, i }))
      .sort((a, b) => a.y - b.y || a.x - b.x || a.i - b.i)[0].i;
    expect(document.querySelector(".atlas-readout strong")?.textContent).toBe(
      WORD_ATLAS.nodes[top].label,
    );
  });

  it("settles on mount when no layout is given (homepage hero)", () => {
    render(<WordAtlas locale="en" variant="hero" />);
    expect(settle).toHaveBeenCalledTimes(1);
  });

  it("ignores a layout that does not match the graph", () => {
    render(<WordAtlas locale="en" layout={[{ x: 0.5, y: 0.5 }]} />);
    expect(settle).toHaveBeenCalledTimes(1);
  });
});
