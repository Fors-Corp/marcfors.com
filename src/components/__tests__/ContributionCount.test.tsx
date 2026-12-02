import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContributionCount } from "@/components/ContributionCount";

describe("ContributionCount", () => {
  it("renders the CV snapshot total for the locale", () => {
    render(<ContributionCount locale="en" fallback={1234} />);
    expect(screen.getByText("1,234")).toBeInTheDocument();
  });
});
