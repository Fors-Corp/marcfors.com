import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";
import { renderToStaticMarkup } from "react-dom/server";
import { AtlasFrame } from "@/components/AtlasFrame";
import { AtlasSnapshot, atlasFigureHtml } from "@/components/AtlasSnapshot";
import { ATLAS_COPY, WORD_ATLAS, WORDKEEP_GRAPH_URL } from "@/data/wordAtlas";
import { settledAtlasLayout } from "@/lib/atlasLayout";

describe("AtlasSnapshot", () => {
  const layout = settledAtlasLayout();

  it("draws every edge and word from the settled layout, hidden from assistive tech", () => {
    const { container } = render(<AtlasSnapshot locale="es" layout={layout} />);
    const stage = container.querySelector(".atlas-stage--snapshot");
    expect(stage).toHaveAttribute("aria-hidden", "true");

    const paths = [...container.querySelectorAll(".atlas-snapshot path")];
    expect(paths.map((p) => p.getAttribute("data-rel"))).toEqual(["syn", "ant", "tr", "rel"]);
    const segments = paths.reduce((n, p) => n + (p.getAttribute("d")?.match(/M/g)?.length ?? 0), 0);
    expect(segments).toBe(WORD_ATLAS.edges.length);

    const nodes = [...container.querySelectorAll(".atlas-snapshot > i")];
    expect(nodes.map((n) => n.getAttribute("data-label"))).toEqual(WORD_ATLAS.nodes.map((n) => n.label));
    expect(nodes.filter((n) => n.classList.contains("hub"))).toHaveLength(14);
    const first = nodes[0] as HTMLElement;
    expect(first.style.getPropertyValue("--x")).toBe(`${Math.round(layout[0].x * 1e4) / 100}%`);
    // Labels come from data-label via CSS, so the drawing adds no text nodes.
    expect(stage?.textContent).toBe("");
  });

  it("ships the real legend and Wordkeep links before any script runs", async () => {
    const { container } = render(<AtlasSnapshot locale="es" layout={layout} />);
    const fig = screen.getByRole("figure");
    expect(within(fig).getByText(ATLAS_COPY.es.hint)).toBeInTheDocument();
    expect(within(fig).getByText("sinónimo")).toBeInTheDocument();
    expect(within(fig).getByRole("link", { name: ATLAS_COPY.es.open })).toHaveAttribute(
      "href",
      WORDKEEP_GRAPH_URL,
    );
    expect(within(fig).queryByRole("application")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("AtlasSnapshot hero", () => {
  it("renders the hero figure (legend, no Wordkeep links) so the canvas swaps in place", () => {
    render(<AtlasSnapshot locale="en" variant="hero" layout={settledAtlasLayout()} />);
    const fig = screen.getByRole("figure");
    expect(fig).toHaveClass("atlas--hero");
    expect(within(fig).getByText(ATLAS_COPY.en.hint)).toBeInTheDocument();
    expect(within(fig).queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("atlasFigureHtml", () => {
  it.each([
    ["en", "embed"],
    ["es", "embed"],
    ["fr", "hero"],
    ["de", "hero"],
  ] as const)("matches AtlasFrame's markup exactly (%s, %s)", (locale, variant) => {
    const react = renderToStaticMarkup(
      <AtlasFrame locale={locale} variant={variant} stage={<b>stage</b>} />,
    );
    expect(atlasFigureHtml(locale, variant, "<b>stage</b>")).toBe(react);
  });

  it("hydrates as one host element", () => {
    const { container } = render(<AtlasSnapshot locale="en" layout={settledAtlasLayout()} />);
    const host = container.firstElementChild;
    expect(host).toHaveClass("atlas-snapshot-host");
    expect(host?.children).toHaveLength(1);
    expect(host?.firstElementChild?.tagName).toBe("FIGURE");
  });
});
