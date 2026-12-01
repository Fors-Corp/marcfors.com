import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { render, screen, waitFor, within } from "@testing-library/react";
import { axe } from "vitest-axe";
import { siNextdotjs, siReact } from "simple-icons";
import { TechnologyChips } from "@/components/TechnologyChips";
import { skills } from "@/data/copy/shared";
import { featured } from "@/data/projects";
import { caseStudyBySlug, listCaseStudySlugs } from "@/data/caseStudies";

describe("TechnologyChips", () => {
  let observerCb: IntersectionObserverCallback | null = null;

  beforeEach(() => {
    observerCb = null;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          observerCb = cb;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function reveal() {
    observerCb?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  }

  it("keeps the chip tree out of server HTML", () => {
    const html = renderToString(<TechnologyChips items={["React", "Next.js"]} />);
    expect(html).toContain("chips-slot");
    expect(html).not.toContain("<svg");
    expect(html).not.toContain("React");
  });

  it("keeps each technology name readable and hides decorative icons from assistive technology", async () => {
    const items = [...new Set([
      ...Object.values(skills).flat(),
      ...featured.flatMap((project) => project.stack),
      ...listCaseStudySlugs().flatMap((slug) => caseStudyBySlug(slug, "en")!.stack),
    ])];
    const { container } = render(<TechnologyChips items={items} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    reveal();
    await waitFor(() => {
      expect(screen.getAllByRole("listitem")).toHaveLength(items.length);
    });
    for (const item of screen.getAllByRole("listitem")) {
      expect(item.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(item.querySelector("svg")).toHaveAttribute("focusable", "false");
      expect(item.querySelector("svg")).toHaveAttribute("width", "16");
      const icon = item.querySelector("use, path");
      expect(icon?.getAttribute("href") ?? icon?.getAttribute("d")).toBeTruthy();
      expect(item.querySelector(".chip")).toHaveAttribute("translate", "no");
    }
    const chips = screen.getAllByRole("listitem").map((item) => item.querySelector(".chip"));
    expect(chips.map((chip) => chip?.textContent)).toEqual(items);
    for (const chip of chips) expect(chip).toBeVisible();
    expect(screen.queryByRole("img")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("uses the same brand icon for versioned labels without changing the displayed name", async () => {
    render(<TechnologyChips items={["React 19", "Next.js 16"]} />);
    reveal();
    await waitFor(() => {
      expect(screen.getByText("React 19").closest("li")?.querySelector("use")).toHaveAttribute(
        "href",
        `/technology-icons.svg#${siReact.slug}`,
      );
    });
    expect(screen.getByText("Next.js 16").closest("li")?.querySelector("use")).toHaveAttribute(
      "href",
      `/technology-icons.svg#${siNextdotjs.slug}`,
    );
  });

  it("retains recruiter highlighting without making the chips interactive", async () => {
    render(<TechnologyChips items={["React", "Jest"]} highlighted={new Set(["React"])} />);
    reveal();
    await waitFor(() => expect(screen.getByText("React").closest(".chip")).toHaveClass("hit"));
    expect(screen.getByText("Jest").closest(".chip")).not.toHaveClass("hit");
    expect(within(screen.getByRole("list")).queryByRole("button")).toBeNull();
  });

  it("gives a future technology a neutral code symbol and preserves its full label", async () => {
    render(<TechnologyChips items={["Future framework"]} />);
    reveal();
    await waitFor(() => expect(screen.getByRole("listitem")).toHaveTextContent("Future framework"));
    const item = screen.getByRole("listitem");
    expect(item.querySelector("svg")).toHaveAttribute("stroke", "currentColor");
    expect(item.querySelector("path")).toHaveAttribute("d", "m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18");
  });
});
