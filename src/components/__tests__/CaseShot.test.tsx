import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { CaseShot } from "@/components/CaseShot";
import { copy } from "@/data/copy";

describe("CaseShot", () => {
  it("shows the product with a name, a caption and its space reserved", async () => {
    const { container } = render(
      <CaseShot slug="fors-torrent" project="Fors Torrent" caption="Demo mode." altTemplate={copy.es.screenshotOf} />,
    );
    const img = screen.getByRole("img", { name: "Captura de pantalla de Fors Torrent" });
    expect(img).toHaveAttribute("src", "/work/fors-torrent-800.webp");
    expect(img.getAttribute("srcset")).toContain("/work/fors-torrent-1600.webp 1600w");
    expect(img).toHaveAttribute("width", "1600");
    expect(Number(img.getAttribute("height"))).toBeGreaterThan(0);
    expect(screen.getByText("Demo mode.").tagName).toBe("FIGCAPTION");
    expect((await axe(container)).violations).toEqual([]);
  });
});
