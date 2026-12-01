import { describe, expect, it } from "vitest";
import { careerBreak, copy, education, experience, languages, skills } from "@/data/copy";
import { LOCALES } from "@/lib/locale";
import { VITAL_NAMES } from "@/lib/vitals";

describe("locale copy", () => {
  it("keeps every locale’s keys in lockstep", () => {
    const keys = Object.keys(copy.en);
    for (const locale of LOCALES) {
      expect(Object.keys(copy[locale])).toEqual(keys);
      expect(Object.keys(copy[locale].skillGroups)).toEqual(Object.keys(copy.en.skillGroups));
      expect(Object.keys(copy[locale].vitalDefs)).toEqual([...VITAL_NAMES]);
      expect(Object.keys(copy[locale].activity)).toEqual(Object.keys(copy.en.activity));
      expect(Object.values(copy[locale].activity.kinds)).toHaveLength(4);
      for (const value of Object.values(copy[locale].activity)) {
        if (typeof value === "string") expect(value.trim()).not.toBe("");
      }
      expect(experience[locale]).toHaveLength(experience.en.length);
      expect(education[locale]).toHaveLength(education.en.length);
      expect(experience[locale][0]?.points.length).toBe(experience.en[0]?.points.length);
    }
  });

  it("actually translates the prose fields (no English left in place)", () => {
    const prose = ["lede", "contactLede", "hirePathLede", "buildPathLede", "privacyLede"] as const;
    for (const locale of LOCALES.filter((l) => l !== "en")) {
      for (const key of prose) {
        expect(copy[locale][key], `${locale}.${key}`).not.toBe(copy.en[key]);
      }
      expect(careerBreak[locale].body, `${locale} career break`).not.toBe(careerBreak.en.body);
      expect(copy[locale].activity.lede).not.toBe(copy.en.activity.lede);
    }
  });

  it("leads with independent practice, not a current Dynatrace role", () => {
    expect(copy.en.breakTitle).toMatch(/independent practice/i);
    expect(careerBreak.en.when).toMatch(/Dec 2025/i);
    expect(careerBreak.en.body).toMatch(/^I ship production-grade software end to end with an agent-driven workflow/);
    expect(careerBreak.en.body).toMatch(/Agents write the code\. I set the rules, route by risk, and only merge what survives\.$/);
    expect(experience.en[0]?.org).toBe("Dynatrace");
    expect(experience.en[0]?.when).toMatch(/Nov 2025/);
    expect(`${careerBreak.en.body} ${experience.en[0]?.body}`).not.toMatch(/currently at Dynatrace/i);
  });

  it("lists CEO and CTO of Fors Corp first, and an Artificial Intelligence engineer, in every locale", () => {
    const engineer =
      /Artificial Intelligence engineer|Ingeniero de inteligencia artificial|Enginyer d'intel·ligència artificial|Ingegnere di intelligenza artificiale|Engenheiro de inteligência artificial|Ingenieur für künstliche Intelligenz|Ingénieur en intelligence artificielle/i;
    const roleNoun = /engineer|ingenier|enginyer|ingegner|engenheir|ingénieur|Ingenieur/i;
    expect(copy.en.headline).toBe("CEO & CTO at Fors Corp · Artificial Intelligence engineer");
    expect(careerBreak.en.title).toBe("CEO & CTO · Artificial Intelligence engineer");
    for (const locale of LOCALES) {
      expect(copy[locale].breakTitle, locale).toMatch(/^Fors Corp\b/);
      expect(copy[locale].headline, locale).toMatch(/^CEO (&|y|i|e|et) CTO /);
      expect(copy[locale].headline, locale).toMatch(engineer);
      expect(copy[locale].headline.indexOf("Fors Corp"), locale).toBeLessThan(copy[locale].headline.search(roleNoun));
      expect(careerBreak[locale].title, locale).toMatch(/^CEO (&|y|i|e|et) CTO · /);
      expect(careerBreak[locale].title, locale).toMatch(engineer);
      expect(copy[locale].metaTitle, locale).toMatch(/Fors Corp/);
      expect(copy[locale].metaDescription, locale).toMatch(/Fors Corp/);
      expect(copy[locale].metaDescription, locale).toMatch(engineer);
      expect(experience[locale][0]?.org, locale).toBe("Dynatrace");
      expect(experience[locale][0]?.when, locale).toMatch(/2025$/);
      expect(
        JSON.stringify({ ui: copy[locale], break: careerBreak[locale], jobs: experience[locale] }),
        locale,
      ).not.toMatch(
        /currently at Dynatrace|actualmente en Dynatrace|actualment a Dynatrace|attualmente (a|in|presso) Dynatrace|atualmente na Dynatrace|derzeit bei Dynatrace|aktuell bei Dynatrace|actuellement (chez|à) Dynatrace/i,
      );
      expect(careerBreak[locale].body, locale).toMatch(/Wordkeep, Mensura, Fors, Forsight/);
      expect(careerBreak[locale].body, locale).toMatch(/6[,. ]125/);
      expect(careerBreak[locale].body, locale).toMatch(/220/);
      expect(careerBreak[locale].body, locale).toMatch(/195/);
      if (locale !== "en") {
        expect(copy[locale].headline, locale).not.toBe(copy.en.headline);
        expect(careerBreak[locale].title, locale).not.toBe(careerBreak.en.title);
      }
    }
  });

  it("makes recruiter and custom-work paths obvious", () => {
    expect(copy.en.kicker).toMatch(/open to work/i);
    expect(copy.en.headline).toMatch(/CEO & CTO at Fors Corp · Artificial Intelligence engineer/);
    expect(copy.en.breakTitle).toMatch(/Fors Corp/);
    expect(copy.en.tagline).toMatch(/LLM agents/);
    expect(Object.values(copy).map((t) => t.proofLine).join("\n")).not.toMatch(/mlaas/);
    expect(copy.en.hirePath).toMatch(/recruiter/i);
    expect(copy.en.buildPath).toMatch(/custom/i);
    expect(copy.en.seeking).toMatch(/AI engineering|LLM agents/i);
    expect(copy.en.seeking).toMatch(/barcelona/i);
    expect(copy.en.seeking).toMatch(/available now/i);
    expect(copy.en.proofMetric).toMatch(/~20%/);
    expect(copy.en.hireCta).toMatch(/hire/i);
    expect(copy.en.buildCta).toMatch(/commission/i);
    expect(copy.en.contactLede).toMatch(/recruiter/i);
    expect(copy.en.contactLede).toMatch(/custom app/i);
  });

  it("covers the CV skill groups", () => {
    expect(skills.frontend).toContain("React");
    expect(skills.frontend).toContain("State management");
    expect(skills.testing).toContain("Playwright");
    expect(skills.engineering).toContain("Agile");
    expect(skills.backend).toContain("Spring");
    expect(languages.en).toMatch(/German beginner/i);
  });

  it("does not claim a blanket ban on third-party analytics while host analytics ships", () => {
    // Vercel Web Analytics is mounted; Signal copy must match /privacy wording.
    for (const locale of LOCALES) {
      expect(copy[locale].signalLede, `${locale}.signalLede`).not.toMatch(
        /No third-party tracker|Sin tracker de terceros|Sense tracker de tercers|Nessun tracker di terzi|Sem tracker de terceiros|Kein Tracker Dritter|Aucun traceur tiers/i,
      );
      expect(copy[locale].controls.csp, `${locale}.controls.csp`).not.toMatch(
        /no third-party scripts|sin scripts de terceros|sense scripts de tercers|nessuno script di terzi|sem scripts de terceiros|keine Drittanbieter-Skripte|aucun script tiers/i,
      );
    }
    expect(copy.en.signalLede).toMatch(/advertising or cross-site trackers/i);
  });

  it("labels the home CTA as go-to-homepage, not back-to-atlas", () => {
    expect(copy.en.homeCta).toBe("Go to homepage");
    expect(copy.es.homeCta).toBe("Ir al inicio");
    expect(copy.ca.homeCta).toBe("Vés a l'inici");
    expect(copy.de.homeCta).toBe("Zur Startseite");
    expect(copy.fr.homeCta).toBe("Aller à l’accueil");
    expect(copy.it.homeCta).toBe("Vai alla home");
    expect(copy.pt.homeCta).toBe("Ir para o início");
    for (const locale of LOCALES) {
      expect(copy[locale].homeCta, `${locale}.homeCta`).not.toMatch(/atlas|atles|atlante/i);
      expect(copy[locale].homeCta.trim()).not.toBe("");
    }
  });
});
