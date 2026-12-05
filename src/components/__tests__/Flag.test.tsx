import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FLAG_SVG, Flag } from "@/components/Flag";
import { LOCALES } from "@/lib/locale";

/** The real colours each flag must carry (no theme tokens, no currentColor). */
const TRUE_COLOURS: Record<(typeof LOCALES)[number], string[]> = {
  en: ["#012169", "#fff", "#C8102E"],
  es: ["#AA151B", "#F1BF00"],
  ca: ["#FCDD09", "#DA121A"],
  it: ["#009246", "#fff", "#CE2B37"],
  pt: ["#046A38", "#DA291C", "#FFE900"],
  de: ["#000", "#DD0000", "#FFCE00"],
  fr: ["#0055A4", "#fff", "#EF4135"],
};

describe("Flag", () => {
  it.each(LOCALES)("renders %s as a decorative data: SVG image, not inline SVG", (locale) => {
    const { container } = render(<Flag locale={locale} className="flag" />);
    // Inline <svg> fills get recoloured by browser forced-dark modes / dark extensions.
    expect(container.querySelector("svg")).toBeNull();
    const img = container.querySelector("img.flag");
    expect(img).toHaveAttribute("alt", "");
    const src = img!.getAttribute("src")!;
    expect(src.startsWith("data:image/svg+xml,")).toBe(true);
    const svg = decodeURIComponent(src.slice("data:image/svg+xml,".length));
    for (const colour of TRUE_COLOURS[locale]) expect(svg).toContain(`"${colour}"`);
  });

  it("uses only literal hex colours, never theme variables", () => {
    for (const body of Object.values(FLAG_SVG)) {
      expect(body).not.toMatch(/var\(|currentColor/);
      for (const [, colour] of body.matchAll(/(?:fill|stroke)="([^"]+)"/g)) {
        expect(colour).toMatch(/^#[0-9A-Fa-f]{3,6}$/);
      }
    }
  });

  it("opts the flag out of browser auto-dark recolouring in CSS", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const rule = css.match(/\.langs \.flag,\s*\.chrome-menu-trigger \.flag\s*\{([^}]*)\}/);
    expect(rule?.[1]).toMatch(/color-scheme:\s*only light/);
  });
});
