import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { DeskEffects } from "@/components/DeskEffects";
import { DEFER_POST_LOAD_DELAY_MS } from "@/components/DeferredMount";

type IdleCallback = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.style.removeProperty("--desk-progress");
});

describe("DeskEffects", () => {
  it("keeps an inert rail until the post-load delay + idle", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let pending: IdleCallback | null = null;
    vi.stubGlobal("requestIdleCallback", (cb: IdleCallback) => {
      pending = cb;
      return 21;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    const { container } = render(
      <div className="desk">
        <DeskEffects />
      </div>,
    );
    expect(container.querySelector(".signal-rail")).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue("--desk-progress")).toBe("");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFER_POST_LOAD_DELAY_MS);
    });
    expect(pending).not.toBeNull();

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 20 });
    });
    expect(document.documentElement.style.getPropertyValue("--desk-progress")).toBe("1");
  });

  it("enhances immediately on pointerdown", async () => {
    vi.stubGlobal("requestIdleCallback", () => 22);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    render(
      <div className="desk">
        <DeskEffects />
      </div>,
    );
    expect(document.documentElement.style.getPropertyValue("--desk-progress")).toBe("");

    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    });
    expect(document.documentElement.style.getPropertyValue("--desk-progress")).toBe("1");
  });
});
