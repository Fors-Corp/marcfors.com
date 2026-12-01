import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  ILIKE_ACCENT_FROM,
  ILIKE_ACCENT_TO,
  contextCoversQuestion,
  escapeIlike,
  foldAccents,
  ilikePattern,
  significantTokens,
} from "@/lib/rag/lexical";

describe("rag lexical helpers", () => {
  it("escapes ILIKE wildcards", () => {
    expect(escapeIlike("100%_done")).toBe("100\\%\\_done");
  });

  it("folds accents into the lexical ILIKE pattern", () => {
    expect(ilikePattern("Dónde")).toBe("%donde%");
    expect(ilikePattern("100%_done")).toBe("%100\\%\\_done%");
    expect(ILIKE_ACCENT_FROM.length).toBe(ILIKE_ACCENT_TO.length);
    for (let i = 0; i < ILIKE_ACCENT_FROM.length; i += 1) {
      expect(foldAccents(ILIKE_ACCENT_FROM[i]!)).toBe(ILIKE_ACCENT_TO[i]);
    }
  });

  it("keeps short letter tokens like CV and drops stopwords", () => {
    expect(significantTokens("What is my CV about?")).toEqual(["CV"]);
    expect(significantTokens("Where is Marc based?")).toEqual(["Marc", "based"]);
  });

  it("tokenizes accented Spanish questions", () => {
    expect(significantTokens("¿Dónde está Marc?")).toEqual(
      expect.arrayContaining(["está", "Marc"]),
    );
  });

  it("does not treat a short token hidden inside another word as coverage", () => {
    expect(
      contextCoversQuestion("Email Marc when available.", "What AI stack does Marc use?"),
    ).toBe(false);
    expect(contextCoversQuestion("Marc uses an AI stack.", "What AI stack does Marc use?")).toBe(
      true,
    );
  });

  it("treats a chunk as covering the remote-roles question only when the fact is present", () => {
    const question = "Is Marc open to remote roles?";
    expect(
      contextCoversQuestion("Open to remote roles and AI engineering roles.", question),
    ).toBe(true);
    expect(contextCoversQuestion("Marc builds design systems.", question)).toBe(false);
  });

  it("keeps the remote-roles fact in the portfolio corpus", () => {
    const corpus = path.join(process.cwd(), "corpus");
    const about = readFileSync(path.join(corpus, "about.md"), "utf8");
    const experience = readFileSync(path.join(corpus, "experience.md"), "utf8");
    expect(about).toMatch(/Open to remote roles/i);
    expect(experience).toMatch(/Open to remote roles/i);
  });
});
