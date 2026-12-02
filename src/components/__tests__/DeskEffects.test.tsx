import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { DeskEffects } from "@/components/DeskEffects";

afterEach(() => {
  document.documentElement.style.removeProperty("--desk-progress");
  vi.restoreAllMocks();
});

describe("DeskEffects", () => {
  it("mounts the signal rail and fills it under reduced motion", () => {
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
    expect(container.querySelector(".signal-rail")).toHaveAttribute("aria-hidden", "true");
    expect(document.documentElement.style.getPropertyValue("--desk-progress")).toBe("1");
  });
});
