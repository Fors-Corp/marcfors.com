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
  AskChatWidget: ({ openOnMount }: { openOnMount?: boolean }) => (
    <div data-testid="ask-widget" data-open-on-mount={String(Boolean(openOnMount))} />
  ),
}));

const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

afterEach(() => {
  pathname.current = "/";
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

  it("shows a static launcher from the first render that links to /ask", () => {
    vi.stubGlobal("requestIdleCallback", () => 5);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.es)} locale="es" />);
    const launcher = screen.getByRole("link", { name: copy.es.askWidgetOpen });
    expect(launcher).toHaveAttribute("href", "/es/ask");
    expect(launcher).toHaveClass("ask-fab-launcher");
    expect(screen.getByRole("complementary", { name: copy.es.askWidgetLauncher })).toContainElement(launcher);
    expect(screen.queryByTestId("ask-widget")).not.toBeInTheDocument();
  });

  it("skips the static launcher on the full Ask page", () => {
    pathname.current = "/es/ask";
    vi.stubGlobal("requestIdleCallback", () => 6);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.es)} locale="es" />);
    expect(screen.queryByRole("link", { name: copy.es.askWidgetOpen })).not.toBeInTheDocument();
  });

  it("a click on the static launcher mounts the widget open, without navigating", async () => {
    vi.stubGlobal("requestIdleCallback", () => 7);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.en)} locale="en" />);
    const launcher = screen.getByRole("link", { name: copy.en.askWidgetOpen });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    await act(async () => {
      launcher.dispatchEvent(click);
    });
    expect(click.defaultPrevented).toBe(true);
    const widget = await screen.findByTestId("ask-widget");
    expect(widget).toHaveAttribute("data-open-on-mount", "true");
    expect(screen.queryByRole("link", { name: copy.en.askWidgetOpen })).not.toBeInTheDocument();
  });

  it("leaves modified clicks to the browser (open /ask in a new tab)", async () => {
    vi.stubGlobal("requestIdleCallback", () => 8);
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    render(<LayoutEnhancers strings={askChatWidgetStrings(copy.en)} locale="en" />);
    const launcher = screen.getByRole("link", { name: copy.en.askWidgetOpen });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, metaKey: true });
    launcher.addEventListener("click", (e) => e.preventDefault()); // keep jsdom from navigating
    await act(async () => {
      launcher.dispatchEvent(click);
    });
    expect(screen.queryByTestId("ask-widget")).not.toBeInTheDocument();
  });
});
