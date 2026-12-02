import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { LayoutEnhancers } from "@/components/LayoutEnhancers";
import { DEFER_POST_LOAD_DELAY_MS } from "@/components/DeferredMount";
import { resetDeferUntilReadyForTests } from "@/components/deferUntilReady";
import { askChatWidgetStrings } from "@/lib/askStrings";
import { copy } from "@/data/copy";

vi.mock("@/components/FontEnhancer", () => ({
  FontEnhancer: () => <div data-testid="font-enhancer" />,
}));

vi.mock("@/components/AskChatWidget", () => ({
  AskChatWidget: () => <div data-testid="ask-widget" />,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetDeferUntilReadyForTests();
});

describe("LayoutEnhancers", () => {
  it("keeps FontEnhancer and Ask off the tree until post-load delay + idle", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let pending: ((deadline: { didTimeout: boolean; timeRemaining: () => number }) => void) | null =
      null;
    vi.stubGlobal("requestIdleCallback", (cb: typeof pending extends null ? never : NonNullable<typeof pending>) => {
      pending = cb;
      return 3;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.en)} locale="en" />);
    expect(screen.queryByTestId("font-enhancer")).not.toBeInTheDocument();
    expect(screen.queryByTestId("ask-widget")).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFER_POST_LOAD_DELAY_MS);
    });
    expect(pending).not.toBeNull();

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 20 });
    });

    expect(await screen.findByTestId("font-enhancer")).toBeInTheDocument();
    expect(screen.getByTestId("ask-widget")).toBeInTheDocument();
  });

  it("mounts on pointerdown without waiting for the post-load delay", async () => {
    vi.stubGlobal("requestIdleCallback", () => 4);
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.en)} locale="en" />);
    expect(screen.queryByTestId("ask-widget")).not.toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    });

    expect(await screen.findByTestId("font-enhancer")).toBeInTheDocument();
    expect(screen.getByTestId("ask-widget")).toBeInTheDocument();
  });
});
