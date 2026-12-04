import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { ATLAS_IDLE_TIMEOUT_MS, WordAtlasLazy } from "@/components/WordAtlasLazy";

type IdleCallback = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void;

vi.mock("@/components/WordAtlas", () => ({
  WordAtlas: ({ locale, layout }: { locale: string; layout?: unknown[] }) => (
    <div data-testid="atlas" data-layout={layout?.length ?? "none"}>
      {locale}
    </div>
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(document, "readyState", {
    configurable: true,
    get: () => "complete",
  });
});

describe("WordAtlasLazy", () => {
  it("keeps the sized placeholder until load idle loads the atlas", async () => {
    let pending: IdleCallback | null = null;
    let timeoutMs = 0;
    vi.stubGlobal("requestIdleCallback", (cb: IdleCallback, opts?: { timeout?: number }) => {
      pending = cb;
      timeoutMs = opts?.timeout ?? 0;
      return 11;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(<WordAtlasLazy locale="en" variant="hero" />);
    expect(document.querySelector(".atlas-stage--loading")).toBeInTheDocument();
    expect(screen.queryByTestId("atlas")).not.toBeInTheDocument();
    expect(timeoutMs).toBe(ATLAS_IDLE_TIMEOUT_MS);

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 50 });
    });

    expect(await screen.findByTestId("atlas")).toHaveTextContent("en");
    expect(document.querySelector(".atlas-stage--loading")).not.toBeInTheDocument();
  });

  it("waits for the window load event before arming idle when the document is still loading", async () => {
    let pending: IdleCallback | null = null;
    Object.defineProperty(document, "readyState", {
      configurable: true,
      get: () => "loading",
    });
    vi.stubGlobal("requestIdleCallback", (cb: IdleCallback) => {
      pending = cb;
      return 12;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(<WordAtlasLazy locale="en" />);
    expect(screen.queryByTestId("atlas")).not.toBeInTheDocument();
    expect(pending).toBeNull();

    await act(async () => {
      window.dispatchEvent(new Event("load"));
    });
    expect(pending).not.toBeNull();

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 50 });
    });
    expect(await screen.findByTestId("atlas")).toHaveTextContent("en");
  });

  it("mounts immediately on pointerdown", async () => {
    vi.stubGlobal("requestIdleCallback", () => 14);
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    render(<WordAtlasLazy locale="ca" variant="hero" />);
    expect(screen.queryByTestId("atlas")).not.toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    });

    expect(await screen.findByTestId("atlas")).toHaveTextContent("ca");
  });

  it("keeps the server snapshot up until the canvas chunk resolves, then hands it the layout", async () => {
    let pending: IdleCallback | null = null;
    vi.stubGlobal("requestIdleCallback", (cb: IdleCallback) => {
      pending = cb;
      return 15;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());
    const layout = [
      { x: 0.1, y: 0.2 },
      { x: 0.3, y: 0.4 },
    ];

    render(
      <WordAtlasLazy
        locale="es"
        layout={layout}
        placeholder={<div data-testid="snapshot" />}
      />,
    );
    expect(screen.getByTestId("snapshot")).toBeInTheDocument();
    expect(document.querySelector(".atlas-stage--loading")).not.toBeInTheDocument();

    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 50 });
    });
    const atlas = await screen.findByTestId("atlas");
    expect(atlas).toHaveAttribute("data-layout", "2");
    expect(screen.queryByTestId("snapshot")).not.toBeInTheDocument();
  });
});
