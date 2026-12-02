import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import {
  DEFER_IDLE_TIMEOUT_MS,
  DEFER_POST_LOAD_DELAY_MS,
  DeferredMount,
} from "@/components/DeferredMount";
import { resetDeferUntilReadyForTests } from "@/components/deferUntilReady";

type IdleCallback = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetDeferUntilReadyForTests();
});

describe("DeferredMount", () => {
  it("keeps the fallback until post-load delay + idle", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let pending: IdleCallback | null = null;
    let timeoutMs = 0;
    vi.stubGlobal("requestIdleCallback", (cb: IdleCallback, opts?: { timeout?: number }) => {
      pending = cb;
      timeoutMs = opts?.timeout ?? 0;
      return 7;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(
      <DeferredMount fallback={<div data-testid="fallback">wait</div>}>
        <div data-testid="child">ready</div>
      </DeferredMount>,
    );
    expect(screen.getByTestId("fallback")).toBeInTheDocument();
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
    expect(pending).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFER_POST_LOAD_DELAY_MS);
    });
    expect(timeoutMs).toBe(DEFER_IDLE_TIMEOUT_MS);
    expect(pending).not.toBeNull();

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 20 });
    });
    expect(screen.getByTestId("child")).toHaveTextContent("ready");
    expect(screen.queryByTestId("fallback")).not.toBeInTheDocument();
  });

  it("mounts immediately on pointerdown", async () => {
    vi.stubGlobal("requestIdleCallback", () => 8);
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(
      <DeferredMount fallback={<div data-testid="fallback">wait</div>}>
        <div data-testid="child">ready</div>
      </DeferredMount>,
    );
    expect(screen.getByTestId("fallback")).toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    });
    expect(screen.getByTestId("child")).toHaveTextContent("ready");
  });
});
