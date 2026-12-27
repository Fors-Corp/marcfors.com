import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Desk } from "@/components/Desk";
import { copy, skills } from "@/data/copy";
import { featured } from "@/data/projects";
import { getAuditSnapshot } from "@/lib/audit";
import { LOCALES, type Locale } from "@/lib/locale";
import { CV_FILENAME, CV_PATH } from "@/lib/site";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("web-vitals", () => ({
  onLCP: vi.fn(),
  onINP: vi.fn(),
  onCLS: vi.fn(),
  onFCP: vi.fn(),
  onTTFB: vi.fn(),
}));

const audit = getAuditSnapshot();
const renderDesk = (locale: Locale = "en") =>
  render(<Desk audit={audit} initialLocale={locale} />);

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
    unobserve() {}
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ ok: true, audit }) }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("Desk", () => {
  it.each(LOCALES)("pairs every project and skill label with a decorative icon (%s)", (locale) => {
    const { container } = renderDesk(locale);
    for (const card of container.querySelectorAll(".project-card")) {
      const chips = card.querySelectorAll(".chips li");
      expect(chips.length).toBeGreaterThan(0);
      for (const chip of chips) expect(chip.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    const stack = container.querySelector("#skills") as HTMLElement;
    expect(within(stack).getAllByRole("heading", { level: 3 })).toHaveLength(Object.keys(skills).length);
    expect(stack.querySelectorAll(".technology-icon")).toHaveLength(Object.values(skills).flat().length);
  });

  it("leads with the name and both roles, Fors Corp first", () => {
    renderDesk();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Marc Fors");
    const role = document.querySelector(".atlas-hero-title .role") as HTMLElement;
    expect(role.querySelector(".role-office")).toHaveTextContent(copy.en.roles[0]);
    expect(role.querySelector(".role-engineer")).toHaveTextContent(copy.en.roles[1]);
    expect(role.textContent).not.toMatch(/·/);
    expect(role.querySelector(".role-office")?.textContent).toMatch(/Fors Corp/);
    expect(role).toHaveTextContent("Artificial Intelligence engineer");
  });

  it("links Ask in the primary nav", () => {
    renderDesk();
    const nav = screen.getByRole("navigation", { name: copy.en.navLabel });
    expect(within(nav).getByRole("link", { name: copy.en.askNav })).toHaveAttribute("href", "/ask");
  });

  it("shows CEO & CTO and Artificial Intelligence engineer as two current roles", () => {
    renderDesk();
    const now = [...document.querySelectorAll("#work .job-now")] as HTMLElement[];
    expect(now).toHaveLength(2);
    expect(within(now[0]!).getByText(copy.en.breakTitle)).toBeInTheDocument();
    expect(within(now[0]!).getByText("CEO & CTO")).toHaveClass("title");
    expect(within(now[1]!).getByText("Artificial Intelligence engineer")).toHaveClass("title");
    expect(now[0]!.querySelector(".title")?.textContent).not.toMatch(/·/);
    expect(now[1]!.querySelector(".title")?.textContent).not.toMatch(/·/);
    expect(now[0]).toHaveTextContent(/founded Fors Corp/i);
    expect(now[1]).toHaveTextContent(/Claude Code, Codex, Cursor and Grok/);
    const dynatrace = document.querySelector("#work .job:not(.job-now)") as HTMLElement;
    expect(within(dynatrace).getByText("Dynatrace")).toBeInTheDocument();
    expect(dynatrace).toHaveTextContent(/2025/);
  });

  it("puts Fors Corp first in featured work, linking forscorp.es but never its private source", () => {
    renderDesk();
    const first = document.querySelector("#projects .project-card") as HTMLElement;
    expect(within(first).getByRole("heading", { name: "Fors Corp" })).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: /view live: fors corp/i })).toHaveAttribute(
      "href",
      "https://forscorp.es",
    );
    expect(within(first).getByRole("link", { name: /case study for fors corp/i })).toHaveAttribute(
      "href",
      "/work/fors-corp",
    );
    expect(within(first).queryByRole("link", { name: /source code for fors corp/i })).toBeNull();
  });

  it("marks the Fors Corp card with the decorative Fors monogram, and no other card", () => {
    renderDesk();
    const cards = [...document.querySelectorAll("#projects .project-card")];
    const marked = cards.filter((card) => card.querySelector("h3 svg.project-mark"));
    expect(marked).toHaveLength(1);
    const mark = marked[0].querySelector("svg.project-mark") as SVGElement;
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark.querySelector('[fill="var(--brass)"]')).not.toBeNull();
    expect(within(marked[0] as HTMLElement).getByRole("heading", { name: "Fors Corp" })).toBeInTheDocument();
  });

  it("puts Finance Dashboard second in featured work with case study and private source", () => {
    renderDesk();
    const first = document.querySelectorAll("#projects .project-card")[1] as HTMLElement;
    expect(within(first).getByRole("heading", { name: "Finance Dashboard" })).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: /case study for finance dashboard/i })).toHaveAttribute(
      "href",
      "/work/finance-dashboard",
    );
    expect(within(first).queryByRole("link", { name: /source code for finance dashboard/i })).toBeNull();
    expect(within(first).getByText(copy.en.private)).toHaveClass("private");
  });

  it("puts Embedded RAG third in featured work with live demo, private source and case study", () => {
    renderDesk();
    const firstCard = document.querySelectorAll("#projects .project-card")[2] as HTMLElement;
    expect(firstCard).toBeTruthy();
    expect(within(firstCard).getByRole("heading", { name: "Embedded RAG" })).toBeInTheDocument();
    expect(within(firstCard).getByRole("link", { name: /view live: embedded rag/i })).toHaveAttribute(
      "href",
      "https://embedded-rag.vercel.app",
    );
    expect(within(firstCard).getByRole("link", { name: /case study for embedded rag/i })).toHaveAttribute(
      "href",
      "/work/embedded-rag",
    );
    expect(within(firstCard).queryByRole("link", { name: /source code for embedded rag/i })).toBeNull();
    expect(within(firstCard).getByText(copy.en.private)).toHaveClass("private");
  });

  it("features Wordkeep fourth, Kevin AI fifth and LMaaS sixth with case studies", () => {
    renderDesk();
    const cards = document.querySelectorAll("#projects .project-card");
    const wordkeep = cards[3] as HTMLElement;
    const kevin = cards[4] as HTMLElement;
    const lmaas = cards[5] as HTMLElement;
    expect(within(wordkeep).getByRole("heading", { name: "Wordkeep" })).toBeInTheDocument();
    expect(within(wordkeep).getByRole("link", { name: /view live: wordkeep/i })).toHaveAttribute(
      "href",
      "https://wordkeep.me",
    );
    expect(within(wordkeep).getByRole("link", { name: /case study for wordkeep/i })).toHaveAttribute(
      "href",
      "/work/wordkeep",
    );
    expect(within(kevin).getByRole("heading", { name: "Kevin AI" })).toBeInTheDocument();
    expect(within(kevin).getByRole("link", { name: /case study for kevin ai/i })).toHaveAttribute(
      "href",
      "/work/kevin-ai",
    );
    expect(within(lmaas).getByRole("heading", { name: "LMaaS" })).toBeInTheDocument();
    expect(within(lmaas).getByRole("link", { name: /case study for lmaas/i })).toHaveAttribute("href", "/work/lmaas");
  });

  it("shows six full cards, then compact ones, each with an opening line and its actions", () => {
    const { container } = renderDesk();
    const cards = [...container.querySelectorAll<HTMLElement>("#projects .project-card")];
    expect(cards).toHaveLength(featured.filter((p) => p.spotlight).length);
    cards.forEach((card, i) => {
      expect(card.classList.contains("project-card--compact"), String(i)).toBe(i >= 6);
      expect(card.querySelector("p")?.textContent?.length).toBeGreaterThan(20);
      expect(card.querySelector(".links a")).not.toBeNull();
    });
  });

  it.each(LOCALES)("answers a recruiter's first questions under the hero (%s)", (locale) => {
    const { container } = renderDesk(locale);
    const facts = container.querySelector(".hero-facts") as HTMLElement;
    const t = copy[locale];
    expect(within(facts).getByRole("heading", { level: 2, name: t.facts.title })).toBeInTheDocument();
    expect(facts.querySelectorAll("dt")).toHaveLength(6);
    // Facts follow the CV: employers, right to work, no phone.
    expect(facts).toHaveTextContent(/Dynatrace, CREALOGIX, T.Systems/);
    expect(facts).toHaveTextContent(t.place);
    expect(facts.textContent).not.toMatch(/\+34/);
    expect(within(facts).getByRole("link")).toHaveAttribute("href", "mailto:developer@marcfors.com");
  });

  it.each(LOCALES)("puts Hire me, the CV and LinkedIn in the hero intro (%s)", (locale) => {
    const { container } = renderDesk(locale);
    const links = [...container.querySelectorAll<HTMLAnchorElement>(".atlas-hero-intro .cta")];
    expect(links.map((a) => a.textContent)).toEqual([copy[locale].hireCta, copy[locale].cvCta, "LinkedIn"]);
    expect(links[0]).not.toHaveClass("ghost");
    expect(links[1]).toHaveAttribute("href", CV_PATH);
    expect(links[2]).toHaveAttribute("href", "https://www.linkedin.com/in/marc-fors");
  });

  it.each(LOCALES)("renders project actions as buttons, the live product filled and labelled as an action (%s)", (locale) => {
    const { container } = renderDesk(locale);
    const t = copy[locale];
    for (const card of container.querySelectorAll<HTMLElement>(".project-card")) {
      const actions = card.querySelector(".links") as HTMLElement;
      const live = actions.querySelector<HTMLAnchorElement>("a.primary");
      if (live) {
        expect(live).toHaveTextContent(t.viewLive);
        expect(actions.firstElementChild).toBe(live);
      }
      for (const link of actions.querySelectorAll("a")) {
        expect(link.querySelector(".btn-arrow")).toHaveAttribute("aria-hidden", "true");
      }
      // The privacy of the source is status, shown beside "Live", never mixed into the actions.
      expect(actions.querySelector(".badge")).toBeNull();
    }
  });

  it("lists every project as a card, with no leftover rows below them", () => {
    const { container } = renderDesk();
    expect(featured.every((project) => project.spotlight)).toBe(true);
    expect(container.querySelector("#projects .repo-row")).toBeNull();
    const source = within(container.querySelector("#projects") as HTMLElement).getByRole("link", {
      name: /source code for fors torrent/i,
    });
    expect(source).toHaveAttribute("href", "https://github.com/marcfs31/torrent");
  });

  it("renders every section, all visible on load — no accordion", () => {
    const { container } = renderDesk();
    for (const id of ["intro", "projects", "work", "skills", "contact", "signal", "edu"]) {
      const section = container.querySelector(`#${id}`);
      expect(section, id).toBeTruthy();
      expect(section, id).toBeVisible();
    }
    // The section headings are plain h2s, not expand/collapse buttons.
    expect(container.querySelector(".fold-head")).toBeNull();
    expect(container.querySelector("[aria-expanded]")).toBeNull();
    expect(container.querySelector("details#more")).toBeNull();
    for (const label of [copy.en.projectsTitle, copy.en.workTitle, copy.en.contactTitle]) {
      expect(screen.getByRole("heading", { level: 2, name: label })).toBeInTheDocument();
    }
  });

  it("downloads the real CV file from the home page and offers no generated PDF", () => {
    renderDesk();
    const download = screen.getByRole("link", { name: copy.en.cvCta });
    // A direct file download, not a link to a page that builds one.
    expect(download).toHaveAttribute("href", CV_PATH);
    expect(download).toHaveAttribute("download", CV_FILENAME);

    // /print produces a PDF from page markup via window.print(); it must not be
    // reachable from the home page, hero or footer.
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.filter((href) => href.endsWith("/print"))).toEqual([]);
  });

  it.each(LOCALES)("puts the priced support link in the top nav, beside Hire me (%s)", (locale) => {
    renderDesk(locale);
    const nav = screen.getByRole("navigation", { name: copy[locale].navLabel });
    const support = within(nav).getByRole("link", { name: copy[locale].supportLink });
    expect(support).toHaveClass("nav-support");
    expect(support).toHaveAttribute("href", "/donate");
    // Same tab, and a plain <a>: <Link> would prefetch /donate and fire its redirect.
    expect(support).not.toHaveAttribute("target");
    expect(support.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(support.nextElementSibling).toHaveClass("nav-hire");
  });

  it("links the footer to the CV viewer page", () => {
    renderDesk("it");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: copy.it.cvTitle })).toHaveAttribute(
      "href",
      "/it/cv",
    );
  });

  it("shows the MF ligature logo in the brand link, its tick on the theme accent", () => {
    renderDesk();
    const brand = document.querySelector("header.top a.brand") as HTMLElement;
    const mark = brand.querySelector("svg.brand-mark");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark).toHaveAttribute("viewBox", "0 0 112 60");
    expect(mark?.querySelector('[fill="var(--brass)"]')).not.toBeNull();
    expect(brand).toHaveTextContent("Marc Fors");
    expect(brand.querySelector("svg.name-wordmark")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws the hero name in the Fors letterforms but keeps it as the h1's text", () => {
    renderDesk();
    const h1 = screen.getByRole("heading", { level: 1, name: "Marc Fors" });
    expect(h1.querySelector("svg.name-wordmark-hero")).toHaveAttribute("aria-hidden", "true");
    expect(h1.querySelector(".sr-only")).toHaveTextContent("Marc Fors");
  });

  it("shows the Fors Corp horizontal lockup in the footer, linking forscorp.es", () => {
    renderDesk("es");
    const footer = screen.getByRole("contentinfo");
    const fors = within(footer).getByRole("link", { name: "Fors Corp" });
    expect(fors).toHaveAttribute("href", "https://forscorp.es");
    expect(fors).toHaveAttribute("target", "_blank");
    expect(fors).toHaveAttribute("rel", "noopener noreferrer");
    const mark = fors.querySelector("svg.fors-lockup");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    // The Fors Corp blue slash follows the theme accent, like the monogram on the card.
    expect(mark?.querySelector('[fill="var(--brass)"]')).not.toBeNull();
  });

  it("links the footer to the privacy notice", () => {
    renderDesk("it");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: copy.it.privacyLink })).toHaveAttribute(
      "href",
      "/it/privacy",
    );
  });

  it("links the footer to the support hub as a plain same-tab link", () => {
    renderDesk("it");
    const footer = screen.getByRole("contentinfo");
    const support = within(footer).getByRole("link", { name: copy.it.supportLink });
    expect(support).toHaveAttribute("href", "/donate");
    // Same tab on purpose: Stripe's success redirect brings the visitor back to /donate/thanks.
    expect(support).not.toHaveAttribute("target");
  });

  it.each(LOCALES)("surfaces Support in the header nav and the contact section (%s)", (locale) => {
    renderDesk(locale);
    const t = copy[locale];
    const nav = screen.getByRole("navigation", { name: t.navLabel });
    const navLink = within(nav).getByRole("link", { name: t.supportLink });
    expect(navLink).toHaveAttribute("href", "/donate");
    expect(navLink).not.toHaveAttribute("target");

    const contact = document.getElementById("contact") as HTMLElement;
    const card = within(contact).getByRole("heading", { name: t.supportNav }).closest(".card") as HTMLElement;
    expect(within(card).getByText(t.supportPathLede)).toBeInTheDocument();
    const cta = within(card).getByRole("link", { name: t.supportLink });
    expect(cta).toHaveAttribute("href", "/donate");
    expect(cta).not.toHaveAttribute("target");
  });

  it("never shows a source link for a private project", () => {
    const { container } = renderDesk();
    const privateProjects = featured.filter((p) => p.private && p.spotlight);
    expect(privateProjects.length).toBeGreaterThan(0);
    for (const project of privateProjects) {
      const card = [...container.querySelectorAll<HTMLElement>(".project-card")].find((el) =>
        el.querySelector("h3")?.textContent === project.name,
      );
      expect(card, project.name).toBeTruthy();
      expect(within(card!).queryByRole("link", { name: copy.en.source })).toBeNull();
    }
  });

  it("distinguishes a live product's status from the privacy of its source", () => {
    renderDesk();
    const card = screen.getByRole("heading", { name: "Gatto" }).closest(".card") as HTMLElement;
    expect(within(card).getByText(copy.en.live, { selector: ".badge" })).not.toHaveClass("private");
    expect(within(card).getByText(copy.en.private)).toHaveClass("private");
  });

  it("emphasises every proof-line token, including the Italian 'Barcellona'", () => {
    const { container } = renderDesk("it");
    const proof = container.querySelector(".proof-line") as HTMLElement;
    const tokens = copy.it.proofLine.split(" · ");
    const bolded = [...proof.querySelectorAll("strong.hit")].map((el) => el.textContent);
    expect(bolded).toEqual(tokens);
    expect(bolded).toContain("Barcellona");
  });

  // WCAG 2.4.9 — the desk repeats SOURCE / LIVE / CASE STUDY once per project,
  // so before the aria-labels landed seven "Source" links shared one accessible
  // name across four different repos. axe reports this as `incomplete` rather
  // than a violation (it cannot know whether same-name links are same-purpose),
  // so the blanket axe scan below would not have caught it. This pins the actual
  // invariant instead: same accessible name implies same destination.
  it("gives every same-named link the same destination", () => {
    const { container } = renderDesk();
    const byName = new Map<string, Set<string>>();
    for (const link of container.querySelectorAll<HTMLAnchorElement>("a[href]")) {
      const name = (link.getAttribute("aria-label") ?? link.textContent ?? "").trim().toLowerCase();
      if (!name) continue;
      const dest = byName.get(name) ?? new Set<string>();
      dest.add(link.getAttribute("href") as string);
      byName.set(name, dest);
    }
    const collisions = [...byName.entries()]
      .filter(([, dests]) => dests.size > 1)
      .map(([name, dests]) => `"${name}" -> ${[...dests].join(", ")}`);
    expect(collisions).toEqual([]);
  });

  it(
    "has no axe violations",
    async () => {
      const { container } = renderDesk();
      expect(await axe(container)).toHaveNoViolations();
    },
    15000, // a full-desk axe scan under coverage instrumentation can outrun the 5s default
  );
});
