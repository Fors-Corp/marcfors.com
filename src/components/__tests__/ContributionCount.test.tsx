import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContributionCount } from "@/components/ContributionCount";

describe("ContributionCount", () => {
  it("shows the snapshot, then the trailing-year total from the activity API", async () => {
    const end = new Date();
    const today = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
    const calendar = Array.from({ length: 365 }, (_, index) => {
      const date = new Date(today);
      date.setUTCDate(date.getUTCDate() - (364 - index));
      return { date: date.toISOString().slice(0, 10), count: 2, level: 1 };
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ calendar }),
    }));

    render(<ContributionCount locale="en" fallback={10} />);
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(await screen.findByText("730")).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
