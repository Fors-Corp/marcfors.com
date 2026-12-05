import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { DeskBootstrap } from "@/components/DeskBootstrap";
import { DESK_DEFER } from "@/components/deskDefer";
import { DEFER_POST_LOAD_DELAY_MS } from "@/components/DeferredMount";
import { resetDeferUntilReadyForTests } from "@/components/deferUntilReady";
import { copy } from "@/data/copy";

vi.mock("@/components/ThemeSwitcher", () => ({
  ThemeSwitcher: () => <div data-testid="theme" />,
}));
vi.mock("@/components/WordAtlas", () => ({
  WordAtlas: ({ layout }: { layout?: unknown[] }) => (
    <div data-testid="atlas" data-layout={layout?.length ?? "none"} />
  ),
}));
vi.mock("@/components/DeskEffects", () => ({
  DeskEffects: () => <div data-testid="effects" />,
}));
vi.mock("@/components/GitHubActivity", () => ({
  GitHubActivity: () => <div data-testid="github" />,
}));
vi.mock("@/components/SignalBoard", () => ({
  SignalBoard: () => <div data-testid="signal" />,
}));
vi.mock("@/components/ContributionCount", () => ({
  ContributionCount: () => <span data-testid="contributions">live</span>,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetDeferUntilReadyForTests();
  for (const id of Object.values(DESK_DEFER)) {
    document.getElementById(id)?.remove();
  }
});

describe("DeskBootstrap", () => {
  it("mounts deferred desk islands after the shared gate", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let pending: ((deadline: { didTimeout: boolean; timeRemaining: () => number }) => void) | null =
      null;
    vi.stubGlobal("requestIdleCallback", (cb: NonNullable<typeof pending>) => {
      pending = cb;
      return 1;
    });
    vi.stubGlobal("cancelIdleCallback", vi.fn());

    for (const id of Object.values(DESK_DEFER)) {
      const node = document.createElement("div");
      node.id = id;
      document.body.appendChild(node);
    }

    const t = copy.en;
    render(
      <DeskBootstrap
        locale="en"
        themeLabel={t.theme}
        themeNames={t.themeNames}
        activity={t.activity}
        signal={{
          signalTitle: t.signalTitle,
          signalLede: t.signalLede,
          auditTitle: t.auditTitle,
          auditBody: t.auditBody,
          auditClean: t.auditClean,
          auditHot: t.auditHot,
          obsTitle: t.obsTitle,
          vitalsTitle: t.vitalsTitle,
          vitalGood: t.vitalGood,
          vitalDefs: t.vitalDefs,
          healthLine: t.healthLine,
          healthWaiting: t.healthWaiting,
          controls: t.controls,
        }}
        audit={{
          generatedAt: "2026-01-01T00:00:00.000Z",
          critical: 0,
          high: 0,
          moderate: 0,
          low: 0,
          info: 0,
          total: 0,
          ok: true,
        }}
        contributionsFallback={10}
        atlasLayout={[
          { x: 0.2, y: 0.3 },
          { x: 0.6, y: 0.7 },
        ]}
      />,
    );

    expect(document.querySelector("[data-testid=theme]")).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFER_POST_LOAD_DELAY_MS);
    });
    expect(pending).not.toBeNull();
    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 20 });
    });

    await waitFor(() => {
      expect(document.querySelector("[data-testid=theme]")).not.toBeNull();
    });
    // The hero canvas waits for its own idle slot, then gets the build-time layout.
    expect(document.querySelector("[data-testid=atlas]")).toBeNull();
    await act(async () => {
      pending?.({ didTimeout: false, timeRemaining: () => 20 });
    });
    await waitFor(() => {
      expect(document.querySelector("[data-testid=atlas]")).toHaveAttribute("data-layout", "2");
    });
    expect(document.querySelector("[data-testid=effects]")).not.toBeNull();
    expect(document.querySelector("[data-testid=github]")).not.toBeNull();
    expect(document.querySelector("[data-testid=signal]")).not.toBeNull();
    expect(document.querySelector("[data-testid=contributions]")).not.toBeNull();
  });
});
