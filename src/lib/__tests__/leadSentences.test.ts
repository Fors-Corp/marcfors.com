import { describe, expect, it } from "vitest";
import { featured } from "@/data/projects";
import { leadSentences } from "@/lib/leadSentences";
import { LOCALES } from "@/lib/locale";

describe("leadSentences", () => {
  it("keeps whole sentences until there is enough to stand alone", () => {
    expect(leadSentences("This atlas. A portfolio with first-party vitals and audits, in seven locales. More.")).toBe(
      "This atlas. A portfolio with first-party vitals and audits, in seven locales.",
    );
  });

  it("does not split version numbers or domains", () => {
    const text = "Scores a shop on WCAG 2.2 AA and on speed at forscorp.es in about one minute flat. Then a report.";
    expect(leadSentences(text)).toBe("Scores a shop on WCAG 2.2 AA and on speed at forscorp.es in about one minute flat.");
  });

  it("returns a short text whole", () => {
    expect(leadSentences("Short.")).toBe("Short.");
  });

  it.each(LOCALES)("opens every project blurb with a complete sentence (%s)", (locale) => {
    for (const project of featured) {
      const blurb = project.blurb[locale];
      const lead = leadSentences(blurb);
      expect(blurb.startsWith(lead), project.name).toBe(true);
      expect(lead, project.name).toMatch(/[.!?]$/);
    }
  });
});
