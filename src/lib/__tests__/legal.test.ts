import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALE_KEY, LOCALES, type Locale } from "@/lib/locale";
import { BANNED_PHONE_PATTERNS, BANNED_PUBLIC_PATTERNS, DEV_EMAIL, PRIVACY_UPDATED } from "@/lib/site";
import { THEME_KEY } from "@/lib/theme";

const ROOT = path.join(process.cwd(), "content", "legal", "privacy");
const read = (locale: string) => fs.readFileSync(path.join(ROOT, `${locale}.mdx`), "utf8");
const headings = (body: string) => body.split("\n").filter((line) => line.startsWith("## ")).length;

const ASK_NEON_LEXICAL: Record<Locale, string> = {
  en: "When the lexical search runs, the server sends the question text to Neon as the search phrase, so Neon sees it then.",
  es: "Cuando se ejecuta la búsqueda léxica, el servidor envía el texto de la pregunta a Neon como frase de búsqueda, así que Neon la ve entonces.",
  ca: "Quan s’executa la cerca lèxica, el servidor envia el text de la pregunta a Neon com a frase de cerca, així que Neon la veu aleshores.",
  it: "Quando parte la ricerca lessicale, il server invia il testo della domanda a Neon come frase di ricerca, quindi Neon la vede in quel caso.",
  pt: "Quando corre a pesquisa lexical, o servidor envia o texto da pergunta à Neon como frase de pesquisa, pelo que a Neon a vê nesse momento.",
  de: "Wenn die lexikalische Suche läuft, sendet der Server den Fragetext als Suchphrase an Neon, sodass Neon ihn dann sieht.",
  fr: "Lorsque la recherche lexicale s’exécute, le serveur envoie le texte de la question à Neon comme phrase de recherche, de sorte que Neon la voit alors.",
};

/** The old exclusive wording. It must not remain as a substring of the new sentence. */
const ASK_HID_NEON: Record<Locale, string> = {
  en: "The Ask server and Anthropic both see the question.",
  es: "El servidor de Ask y Anthropic ven la pregunta.",
  ca: "El servidor d’Ask i Anthropic veuen la pregunta.",
  it: "Il server di Ask e Anthropic vedono la domanda.",
  pt: "O servidor do Ask e a Anthropic veem a pergunta.",
  de: "Der Ask-Server und Anthropic sehen die Frage.",
  fr: "Le serveur d’Ask et Anthropic voient la question.",
};

const ASK_NEON_DOES_NOT_WRITE: Record<Locale, string> = {
  en: "does not write your question into that index",
  es: "no escribe tu pregunta en ese índice",
  ca: "no escriu la teva pregunta en aquest índex",
  it: "non scrive la tua domanda in quell’indice",
  pt: "não escreve a tua pergunta nesse índice",
  de: "schreibt deine Frage nicht in diesen Index",
  fr: "n’écrit pas votre question dans cet index",
};

/** Participants the notice may name. Anthropic is not on the public DPF list. */
const DPF_CERTIFIED: Record<Locale, string> = {
  en: "Vercel Inc. and Stripe are certified under the EU-US Data Privacy Framework",
  es: "Vercel Inc. y Stripe cuentan con la certificación del Marco de Privacidad de Datos UE-EE. UU.",
  ca: "Vercel Inc. i Stripe compten amb la certificació de l'EU-US Data Privacy Framework",
  it: "Vercel Inc. e Stripe sono certificati nell'ambito dell'EU-US Data Privacy Framework",
  pt: "A Vercel Inc. e a Stripe estão certificadas ao abrigo do Quadro de Privacidade de Dados UE-EUA",
  de: "Vercel Inc. und Stripe sind nach dem EU-US Data Privacy Framework zertifiziert",
  fr: "Vercel Inc. et Stripe sont certifiés au titre du cadre de protection des données UE-États-Unis (EU-US Data Privacy Framework)",
};

const ASK_TRANSCRIPT_NOT_STORED: Record<Locale, string> = {
  en: "This site does not store the transcript.",
  es: "Este sitio no guarda la transcripción.",
  ca: "Aquest lloc no desa la transcripció.",
  it: "Questo sito non conserva la trascrizione.",
  pt: "Este site não guarda a transcrição.",
  de: "Diese Website speichert das Transkript nicht.",
  fr: "Ce site ne conserve pas la transcription.",
};

describe("privacy and legal notice", () => {
  it("dates the Ask and GitHub activity disclosures", () => {
    expect(PRIVACY_UPDATED).toBe("2026-12-01");
  });

  it.each(LOCALES)("%s discloses the first-party GitHub activity endpoint", (locale) => {
    expect(read(locale)).toContain("/api/github-activity");
    expect(read(locale)).toContain("GitHub");
  });

  it.each(LOCALES)("%s names Vercel and Stripe, not Anthropic, on the Data Privacy Framework", (locale) => {
    const body = read(locale);
    expect(body).toContain(DPF_CERTIFIED[locale]);
    expect(body).not.toContain("Anthropic are certified");
    expect(body).not.toContain("and Anthropic are certified");
    expect(body).not.toMatch(
      /Anthropic[^.]{0,80}(certified|certificad|zertifiziert|certifiés|certificati|certificadas|certificats)/i,
    );
  });

  it.each(LOCALES)("%s discloses portfolio Ask (Neon + Anthropic)", (locale) => {
    const body = read(locale);
    expect(body).toContain("/api/ask");
    expect(body).toContain("Neon");
    expect(body).toContain("Anthropic");
    expect(body).toContain(ASK_NEON_LEXICAL[locale]);
    expect(body).toContain(ASK_NEON_DOES_NOT_WRITE[locale]);
    expect(body).not.toContain(ASK_HID_NEON[locale]);
    expect(body).toContain(ASK_TRANSCRIPT_NOT_STORED[locale]);
    expect(body).not.toMatch(/end-to-end|bout en bout|Ende-zu-Ende|extremo a extremo|extrem a extrem|ponta a ponta/i);
  });

  it.each(LOCALES)("has a non-empty %s file", (locale) => {
    const file = path.join(ROOT, `${locale}.mdx`);
    expect(fs.existsSync(file), `${locale}.mdx exists`).toBe(true);
    expect(read(locale).trim().length).toBeGreaterThan(0);
  });

  it.each(LOCALES)("%s has the same section count as English", (locale) => {
    expect(headings(read(locale))).toBe(headings(read("en")));
  });

  it.each(LOCALES.filter((l) => l !== "en"))("%s is translated, not a copy of English", (locale) => {
    expect(read(locale).trim()).not.toBe(read("en").trim());
  });

  it.each(LOCALES)("%s names what the site actually stores and who processes it", (locale) => {
    const body = read(locale);
    for (const needle of [LOCALE_KEY, THEME_KEY, DEV_EMAIL, "Vercel", "Stripe", "aepd.es", "/api/vitals"]) {
      expect(body, `${locale} mentions ${needle}`).toContain(needle);
    }
  });

  it.each(LOCALES)("%s leaks no banned address, host or phone number", (locale) => {
    const body = read(locale);
    for (const pattern of [...BANNED_PUBLIC_PATTERNS, ...BANNED_PHONE_PATTERNS]) {
      expect(body, `${locale} matches ${pattern}`).not.toMatch(pattern);
    }
  });

  it("addresses Do Not Track and Global Privacy Control in English", () => {
    const body = read("en");
    expect(body).toContain("Do Not Track");
    expect(body).toContain("Global Privacy Control");
  });
});
