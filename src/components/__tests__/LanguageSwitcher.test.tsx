import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { copy } from "@/data/copy";
import { LOCALE_CODES, LOCALE_KEY, LOCALE_LABELS, LOCALES } from "@/lib/locale";

beforeEach(() => {
  window.localStorage.clear();
});

describe("LanguageSwitcher", () => {
  it("opens as a dropdown with every locale linked and the current one marked", async () => {
    const { container } = render(
      <LanguageSwitcher locale="de" langLabel={copy.de.lang} pathRest="/work/iterm-studio" />,
    );
    const details = container.querySelector("details.langs-menu");
    const panel = container.querySelector(".chrome-menu-panel.langs");
    // Panel must be a direct child of <details> for `.chrome-menu[open] > .chrome-menu-panel`.
    expect(details?.contains(panel)).toBe(true);
    expect(panel?.parentElement).toBe(details);
    expect(screen.getByRole("group", { name: copy.de.lang })).toBeInTheDocument();
    const trigger = container.querySelector("summary.chrome-menu-trigger");
    expect(trigger).toHaveAttribute("aria-label", `${copy.de.lang}: DE`);
    expect(trigger).toHaveTextContent("DE");

    await userEvent.click(trigger!);
    const de = screen.getByRole("link", { name: "DE · Deutsch" });
    expect(de).toHaveAttribute("aria-current", "page");
    expect(de).toHaveAttribute("hreflang", "de");

    const es = screen.getByRole("link", { name: "ES · Español" });
    expect(es).toHaveAttribute("href", "/es/work/iterm-studio");
    expect(es).not.toHaveAttribute("aria-current");
  });

  it("includes each visible language code in its accessible name for voice control", () => {
    render(<LanguageSwitcher locale="en" langLabel={copy.en.lang} />);
    for (const locale of LOCALES) {
      const link = screen.getByRole("link", { name: `${LOCALE_CODES[locale]} · ${LOCALE_LABELS[locale]}` });
      expect(link).toHaveTextContent(LOCALE_CODES[locale]);
    }
  });

  it("remembers the locale when a language link is chosen", async () => {
    const { container } = render(
      <LanguageSwitcher locale="en" langLabel={copy.en.lang} pathRest="/print" />,
    );
    // jsdom does not run inline <script>; evaluate the persist snippet ourselves.
    const script = container.querySelector("script");
    expect(script?.textContent).toContain(LOCALE_KEY);
    // eslint-disable-next-line no-eval -- test harness for the inline persist script
    (0, eval)(script!.textContent!);

    await userEvent.click(container.querySelector("summary.chrome-menu-trigger")!);
    await userEvent.click(screen.getByRole("link", { name: "CA · Català" }));

    expect(window.localStorage.getItem(LOCALE_KEY)).toBe("ca");
  });
});
