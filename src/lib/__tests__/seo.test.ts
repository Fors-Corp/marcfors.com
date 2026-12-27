import { describe, expect, it } from "vitest";
import { caseStudyBySlug, listCaseStudySlugs } from "@/data/caseStudies";
import { copy } from "@/data/copy";
import { LOCALES, localeUrl } from "@/lib/locale";
import {
  BARCELONA,
  caseStudyJsonLd,
  CRAWL_ROBOTS,
  cvPageJsonLd,
  isoDateTime,
  KNOWS_ABOUT,
  JOB_TITLES,
  OCCUPATIONS,
  pageSocialMetadata,
  PERSON_ID,
  portfolioJsonLd,
  privacyPageJsonLd,
  profilePageJsonLd,
  siteJsonLd,
  WEBSITE_ID,
} from "@/lib/seo";
import { CV_PATH, FORS_CORP_URL, GITHUB_URL, LINKEDIN_URL, PRIVACY_UPDATED, RELEASE_DATE, SITE_NAME, SITE_URL } from "@/lib/site";

type Node = Record<string, unknown>;
const nodeOf = (graph: { "@graph": Node[] }, type: string) => graph["@graph"].find((n) => n["@type"] === type);

describe("home metadata copy", () => {
  it.each(LOCALES)("%s title leads with the name and fits a SERP title", (locale) => {
    const { metaTitle, metaDescription } = copy[locale];
    expect(metaTitle.startsWith(SITE_NAME)).toBe(true);
    expect(metaTitle.length).toBeLessThanOrEqual(65);
    // The searches it has to win: "AI software engineer", "software engineer Barcelona".
    expect(metaTitle).toMatch(/Barcel+on/);
    expect(metaTitle).toMatch(/software|Software|logiciel/);
    expect(metaTitle).toMatch(/\b(AI|IA|KI)\b/);
    if (locale === "en") expect(metaTitle).toContain("AI Software Engineer in Barcelona");
    expect(metaDescription).toMatch(/AI software engineer/i);
    expect(copy[locale].lede).toMatch(/AI software engineer/i);
    expect(metaDescription).toMatch(/Barcel+on/);
    expect(metaDescription).toMatch(/software|Software|logiciel/);
    expect(metaDescription.length).toBeLessThanOrEqual(185);
    for (const term of [SITE_NAME, "LLM", "Claude Code", "MCP"]) expect(metaDescription).toContain(term);
  });
});

describe("site JSON-LD graph", () => {
  it.each(LOCALES)("%s links WebSite and Person through stable ids", (locale) => {
    const graph = siteJsonLd();
    const site = nodeOf(graph, "WebSite")!;
    const person = nodeOf(graph, "Person")!;
    expect(site["@id"]).toBe(WEBSITE_ID);
    expect(site.publisher).toEqual({ "@id": PERSON_ID });
    expect(person["@id"]).toBe(PERSON_ID);
    expect(person.url).toBe(SITE_URL);
    expect(site.inLanguage).toEqual([...LOCALES]);
    expect(profilePageJsonLd(locale).url).toBe(localeUrl(locale, "/", SITE_URL));
  });

  it("describes the person with the role phrasings and topics to rank for", () => {
    const person = nodeOf(siteJsonLd(), "Person")!;
    expect(person.name).toBe(SITE_NAME);
    expect(person.givenName).toBe("Marc");
    expect(person.familyName).toBe("Fors");
    expect(person.jobTitle).toEqual([...JOB_TITLES]);
    expect(person.jobTitle).toEqual(["CEO & CTO", "Artificial Intelligence Engineer"]);
    expect((person.worksFor as Node).name).toBe("Fors Corp");
    expect((person.hasOccupation as Node[]).map((o) => o.name)).toEqual([...OCCUPATIONS]);
    expect(OCCUPATIONS[0]).toBe("Artificial Intelligence Engineer");
    expect(OCCUPATIONS).toContain("AI Software Engineer");
    expect(OCCUPATIONS).toContain("LLM Engineer");
    expect(OCCUPATIONS).toContain("Software Engineer");
    for (const occupation of person.hasOccupation as Node[]) {
      expect(occupation.occupationLocation).toEqual(BARCELONA);
    }
    expect(BARCELONA.sameAs).toBe("https://www.wikidata.org/wiki/Q1492");
    expect(person.address).toMatchObject({ addressLocality: "Barcelona", addressCountry: "ES" });
    expect(person.workLocation).toEqual(BARCELONA);
    expect(person.worksFor).toMatchObject({ name: "Fors Corp", url: FORS_CORP_URL });
    expect(person.description).toBe(copy.en.metaDescription);
    expect(person.knowsAbout).toEqual([...KNOWS_ABOUT]);
    expect(KNOWS_ABOUT).toContain("Claude Code");
    expect(KNOWS_ABOUT).toContain("Model Context Protocol (MCP)");
    expect(person.sameAs).toEqual(expect.arrayContaining([GITHUB_URL, LINKEDIN_URL]));
    // Privacy: the public mailbox only, never a phone or Gmail address.
    expect(JSON.stringify(person)).not.toMatch(/gmail|\+34|telephone/i);
  });
});

describe("profile page JSON-LD", () => {
  it.each(LOCALES)("%s points at the shared Person and the release date", (locale) => {
    const page = profilePageJsonLd(locale) as Node;
    expect(page["@type"]).toBe("ProfilePage");
    expect(page.mainEntity).toEqual({ "@id": PERSON_ID });
    expect(page.isPartOf).toEqual({ "@id": WEBSITE_ID });
    expect(page.url).toBe(localeUrl(locale, "/", SITE_URL));
    expect(page.name).toBe(copy[locale].metaTitle);
    expect(page.dateModified).toBe(isoDateTime(RELEASE_DATE));
  });
});

describe("leaf page social metadata", () => {
  it.each(LOCALES)("%s uses page-specific titles, descriptions, and images", (locale) => {
    const title = "Curriculum vitae — Marc Fors";
    const description = "A page-specific CV description.";
    const url = localeUrl(locale, "/cv", SITE_URL);
    const metadata = pageSocialMetadata({ locale, title, description, url });

    expect(metadata.openGraph).toMatchObject({
      type: "website",
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: expect.any(String),
    });
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({
        url: localeUrl(locale, "/opengraph-image", SITE_URL),
        width: 1200,
        height: 630,
      }),
    ]);
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title,
      description,
      images: [expect.objectContaining({ url: localeUrl(locale, "/twitter-image", SITE_URL), width: 1200, height: 630 })],
    });
  });

  it("preserves article authors for case studies", () => {
    const metadata = pageSocialMetadata({
      locale: "en",
      title: "Study — Case study",
      description: "Study summary",
      url: `${SITE_URL}/work/study`,
      type: "article",
      authors: [SITE_NAME],
    });
    expect(metadata.openGraph).toMatchObject({ type: "article", authors: [SITE_NAME] });
  });
});

describe("case study JSON-LD", () => {
  const slugs = listCaseStudySlugs();

  it.each(slugs)("%s has a two-step breadcrumb and an authored work node", (slug) => {
    const study = caseStudyBySlug(slug, "en")!;
    const graph = caseStudyJsonLd("en", study);
    const crumbs = nodeOf(graph, "BreadcrumbList")!.itemListElement as Node[];
    expect(crumbs.map((c) => c.position)).toEqual([1, 2]);
    expect(crumbs[0]).toMatchObject({ name: SITE_NAME, item: SITE_URL });
    expect(crumbs[1]).toMatchObject({ name: study.project, item: `${SITE_URL}/work/${slug}` });

    const work = graph["@graph"][1] as Node;
    expect(work["@type"]).toBe(study.repo ? "SoftwareSourceCode" : "CreativeWork");
    expect(work.author).toEqual({ "@id": PERSON_ID });
    expect(work.description).toBe(study.description);
    if (study.shot) expect(work.image).toBe(`${SITE_URL}/work/${slug}-1600.webp`);
    if (study.repo) expect(work.codeRepository).toBe(study.repo);
  });

  it("localizes the breadcrumb target", () => {
    const study = caseStudyBySlug(slugs[0], "de")!;
    const crumbs = nodeOf(caseStudyJsonLd("de", study), "BreadcrumbList")!.itemListElement as Node[];
    expect(crumbs[1].item).toBe(`${SITE_URL}/de/work/${slugs[0]}`);
  });
});

describe("crawl robots", () => {
  it("lets every crawler use a large image preview and an uncapped snippet", () => {
    expect(CRAWL_ROBOTS).toMatchObject({
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    });
  });
});

describe("portfolio JSON-LD", () => {
  it("points Fors Photography at its case study without a private codeRepository", () => {
    const list = portfolioJsonLd("en") as Node;
    const items = list.itemListElement as Node[];
    const photo = items.map((entry) => entry.item as Node).find((item) => item.name === "Fors Photography");
    expect(photo).toMatchObject({
      url: "https://marcfors.com/work/fors-photography",
      sameAs: ["https://www.forsphoto.com"],
    });
    expect(photo).not.toHaveProperty("codeRepository");
    expect(String(photo?.description)).toContain("forsphoto.com");
    expect(list.numberOfItems).toBe(items.length);
    expect(items.map((entry) => entry.position)).toEqual(items.map((_, index) => index + 1));
    expect(JSON.stringify(list)).not.toMatch(/gmail|\+34/i);
  });
});

describe("cv and privacy JSON-LD", () => {
  it("describes the CV as a PDF authored by the person", () => {
    const graph = cvPageJsonLd("es");
    const doc = nodeOf(graph, "DigitalDocument")!;
    expect(doc.url).toBe(`${SITE_URL}/es/cv`);
    expect(doc.author).toEqual({ "@id": PERSON_ID });
    expect(doc.associatedMedia).toMatchObject({ contentUrl: `${SITE_URL}${CV_PATH}`, encodingFormat: "application/pdf" });
    const crumbs = nodeOf(graph, "BreadcrumbList")!.itemListElement as Node[];
    expect(crumbs[1].item).toBe(`${SITE_URL}/es/cv`);
  });

  it("dates the privacy page from the legal prose, not the release", () => {
    const graph = privacyPageJsonLd("de");
    const page = nodeOf(graph, "WebPage")!;
    expect(page.url).toBe(`${SITE_URL}/de/privacy`);
    expect(page.inLanguage).toBe("de");
    expect(page.dateModified).toBe(isoDateTime(PRIVACY_UPDATED));
    expect(page.about).toEqual({ "@id": PERSON_ID });
  });
});

describe("dateModified format", () => {
  it("is a full ISO 8601 datetime with a time zone, never a bare date", () => {
    expect(isoDateTime("2026-11-09")).toBe("2026-11-09T00:00:00Z");
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
    const study = caseStudyBySlug(listCaseStudySlugs()[0], "en")!;
    const stamps = LOCALES.flatMap((locale) => [
      profilePageJsonLd(locale).dateModified,
      (cvPageJsonLd(locale)["@graph"][1] as Node).dateModified,
      (privacyPageJsonLd(locale)["@graph"][1] as Node).dateModified,
      (caseStudyJsonLd(locale, study)["@graph"][1] as Node).dateModified,
    ]);
    expect(stamps).toHaveLength(LOCALES.length * 4);
    for (const stamp of stamps) expect(stamp).toMatch(iso);
  });
});
