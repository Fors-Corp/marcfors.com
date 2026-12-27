/**
 * The site's own copy, as one Ask source. It is generated from the English copy
 * the pages render, so a homepage change is indexed without editing corpus/.
 */
import { ui } from "@/data/copy/en";
import { featured } from "@/data/projects";
import { LOCALES, LOCALE_LABELS } from "@/lib/locale";
import { SITE_URL, SITE_VERSION } from "@/lib/site";

import type { SeedDocument } from "./corpusDocs.js";

export const SITE_SOURCE_PATH = "site.md";

export function siteDocument(): SeedDocument {
  const { facts, controls } = ui;
  const studies = featured.filter((project) => project.caseStudy);
  const sections = [
    `# ${SITE_URL.replace(/^https?:\/\//, "")}, the website\n\nMarc Fors's portfolio, version ${SITE_VERSION}. Lines in the first person are Marc's own words from the site.`,
    `## Homepage\n\n${ui.roles.join(". ")}.\n${ui.tagline}\n${ui.lede}\nWorks with: ${ui.now}.`,
    [
      `## ${facts.title}`,
      "",
      `${facts.experience}: ${facts.experienceValue}.`,
      `${facts.focus}: ${ui.now}.`,
      `${facts.location}: ${ui.place}.`,
      `${facts.openTo}: ${facts.openToValue}.`,
      `${ui.langsTitle}: ${facts.languagesValue}.`,
      `Availability: ${ui.seeking}.`,
      `Proof: ${ui.proofMetric}`,
    ].join("\n"),
    `## Pages\n\n${[
      `Homepage with work, projects, skills, education and contact: ${SITE_URL}`,
      `${ui.cvTitle}: ${SITE_URL}/cv. ${ui.cvLede}`,
      `${ui.askTitle}: ${SITE_URL}/ask`,
      `${ui.traceTitle}: ${SITE_URL}/lab/trace. ${ui.traceLede}`,
      `${ui.privacyTitle}: ${SITE_URL}/privacy. ${ui.privacyLede}`,
    ].join("\n")}`,
    `## Case studies\n\n${studies
      .map((project) => `${project.name}: ${SITE_URL}/work/${project.caseStudy}`)
      .join("\n")}`,
    `## Languages and themes of the website\n\nThe site is published in ${LOCALES.map((locale) => LOCALE_LABELS[locale]).join(", ")}. Colour themes: ${Object.values(ui.themeNames).join(", ")}.`,
    `## Security, privacy and performance of the website\n\n${ui.signalLede}\n${Object.values(controls).join(".\n")}.`,
    `## Support\n\n${ui.supportLink}. ${ui.supportPathLede}`,
  ];
  return { sourcePath: SITE_SOURCE_PATH, text: sections.join("\n\n") };
}
