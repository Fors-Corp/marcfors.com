import { describe, expect, it } from "vitest";

import { copy } from "@/data/copy";
import { LOCALES } from "@/lib/locale";
import { expandQuestion } from "@/lib/rag/expand";

describe("expandQuestion", () => {
  it.each([
    ["¿Dónde vive Marc?", "Barcelona"],
    ["On viu en Marc?", "Barcelona"],
    ["Wo ist Marc ansässig?", "Barcelona"],
    ["Où habite Marc ?", "Barcelona"],
    ["Dove vive Marc?", "Barcelona"],
    ["Onde vive o Marc?", "Barcelona"],
    ["¿Qué idiomas habla?", "languages"],
    ["Welche Sprachen spricht er?", "languages"],
    ["Quelles langues parle-t-il ?", "languages"],
    ["Ist Marc offen für Fernarbeit?", "remote"],
    ["Quina és la seva experiència professional?", "experience"],
    ["Welche KI-Systeme hat Marc gebaut?", "LLM"],
  ])("adds the corpus word for %s", (question, term) => {
    const query = expandQuestion(question);
    expect(query.startsWith(question)).toBe(true);
    expect(query.slice(question.length)).toContain(term);
  });

  it("covers the sample questions of every locale", () => {
    const topics = [/LLM/, /remote/, /Barcelona/, /Dynatrace/];
    for (const locale of LOCALES) {
      topics.forEach((topic, index) => {
        expect(expandQuestion(copy[locale].askSamples[index]!), `${locale} ${index}`).toMatch(topic);
      });
    }
  });

  it("leaves other questions alone and does not match inside words", () => {
    expect(expandQuestion("What is Mensura?")).toBe("What is Mensura?");
    expect(expandQuestion("Is it available offline, said Aida")).not.toContain("LLM");
  });
});
