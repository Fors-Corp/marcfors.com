import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import {
  ATLAS_IDLE_TIMEOUT_MS,
  ATLAS_POST_LOAD_DELAY_MS,
  WordAtlasLazy,
} from "@/components/WordAtlasLazy";

type IdleCallback = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void;

vi.mock("@/components/WordAtlas", () => ({
  WordAtlas: ({ locale }: { locale: string }) => <div data-testid="atlas">{locale}</div>,
}));

function installIdleGate() {
  let pending: IdleCallback | null = null;
  let timeoutMs = 0;
  vi.stubGlobal(
    "requestIdleCallback",
    (cb: IdleCallback, opts?: { timeout?: number }) => {
      pending = cb;
      timeoutMs = opts?.timeout ?? 0;
      return 11;
    },
  );
  vi.stubGlobal("cancelIdleCallback", vi.fn());
  return {
    timeoutMs: () => timeoutMs,
    pending: () => pending,
    fire() {
      const cb = pending;
      pending = null;
      cb?.({ didTimeout: false, timeRemaining: () => 50 });
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Object.defineProperty(document, "readyState", {
    configurable: true,
    get: () => "complete",
  });
});

describe("WordAtlasLazy", () => {
  it("keeps the sized placeholder until post-load delay + idle loads the atlas", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const idle = installIdleGate();

    render(<WordAtlasLazy locale="en" variant="hero" />);
    expect(document.querySelector(".atlas-stage--loading")).toBeInTheDocument();
    expect(screen.queryByTestId("atlas")).not.toBeInTheDocument();
    expect(idle.timeoutMs()).toBe(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ATLAS_POST_LOAD_DELAY_MS);
    });
    expect(idle.timeoutMs()).toBe(ATLAS_IDLE_TIMEOUT_MS);

    await act(async () => {
      idle.fire();
    });

    expect(await screen.findByTestId("atlas")).toHaveTextContent("en");
    expect(document.querySelector(".atlas-stage--loading")).not.toBeInTheDocument();
  });

  it("waits for the window load event before the post-load delay when still loading", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    Object.defineProperty(document, "readyState", {
      configurable: true,
      get: () => "loading",
    });
    const idle = installIdleGate();

    render(<WordAtlasLazy locale="en" variant="hero" />);
    expect(screen.queryByTestId("atlas")).not.toBeInTheDocument();
    expect(idle.pending()).toBeNull();

    await act(async () => {
      window.dispatchEvent(new Event("load"));
    });
    expect(idle.pending()).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ATLAS_POST_LOAD_DELAY_MS);
    });
    expect(idle.pending()).not.toBeNull();

    await act(async () => {
      idle.fire();
    });
    expect(await screen.findByTestId("atlas")).toHaveTextContent("en");
  });
});
