import { describe, expect, it } from "vitest";
import {
  CV_SOURCE_PATH,
  foldAccents,
  namedSourcePaths,
  prefersCvSource,
  rankLexicalHits,
  reciprocalRankFusion,
  significantTokens,
} from "@/lib/rag/lexical";
import { preferCvChunks } from "@/lib/rag/rank";
import type { ChunkRow } from "@/lib/rag/types";

describe("CV-aware retrieval helpers", () => {
  it("detects named CV paths in the question", () => {
    expect(namedSourcePaths("What does marc-fors-cv.pdf say about Wordkeep?")).toEqual([
      CV_SOURCE_PATH,
    ]);
    expect(namedSourcePaths("See cv/marc-fors-cv.pdf")).toEqual([CV_SOURCE_PATH]);
    expect(namedSourcePaths("Where is Marc based?")).toEqual([]);
  });

  it("prefers CV retrieve for résumé wording", () => {
    expect(prefersCvSource("What does my CV say about Dynatrace?")).toBe(true);
    expect(prefersCvSource("Qué dice el currículum sobre Mensura?")).toBe(true);
    expect(prefersCvSource("Please summarise my résumé")).toBe(true);
    expect(prefersCvSource("Was steht im Lebenslauf zu Dynatrace?")).toBe(true);
    expect(prefersCvSource("What is Wordkeep?")).toBe(false);
    expect(prefersCvSource("What is the Wordkeep pdf?")).toBe(false);
    expect(prefersCvSource("¿Qué documento describe Finance Dashboard?")).toBe(false);
  });

  it("folds accents for Spanish tokens", () => {
    expect(foldAccents("dónde")).toBe("donde");
    expect(significantTokens("¿Dónde vive Marc?")).toEqual(
      expect.arrayContaining(["vive", "Marc"]),
    );
  });

  it("does not rank a short token that only appears inside another word", () => {
    const ranked = rankLexicalHits(
      [
        { content: "Email is public", source_path: "contact.md", chunk_index: 0 },
        { content: "The AI practice", source_path: "about.md", chunk_index: 1 },
      ],
      ["AI"],
      2,
    );
    expect(ranked[0]?.source_path).toBe("about.md");
  });

  it("ranks lexical hits toward CV paths and multi-token overlap", () => {
    const ranked = rankLexicalHits(
      [
        {
          content: "Wordkeep teaches languages",
          source_path: "projects.md",
          chunk_index: 0,
          tokenHits: 0,
        },
        {
          content: "Languages: Spanish, Catalan (native); Italian (intermediate)",
          source_path: CV_SOURCE_PATH,
          chunk_index: 1,
          tokenHits: 0,
        },
      ],
      ["Languages", "Italian"],
      2,
    );
    expect(ranked[0]?.source_path).toBe(CV_SOURCE_PATH);
  });

  it("fuses vector and lexical lists with RRF", () => {
    const fused = reciprocalRankFusion(
      [
        [
          {
            key: "about.md::0",
            row: {
              content: "about",
              source_path: "about.md",
              chunk_index: 0,
              tokenHits: 0,
              distance: 0.2,
            },
          },
        ],
        [
          {
            key: `${CV_SOURCE_PATH}::0`,
            row: {
              content: "cv",
              source_path: CV_SOURCE_PATH,
              chunk_index: 0,
              tokenHits: 2,
              distance: 0,
            },
          },
          {
            key: "about.md::0",
            row: {
              content: "about",
              source_path: "about.md",
              chunk_index: 0,
              tokenHits: 1,
              distance: 0,
            },
          },
        ],
      ],
      2,
    );
    expect(fused.map((r) => r.source_path)).toContain(CV_SOURCE_PATH);
    expect(fused.map((r) => r.source_path)).toContain("about.md");
  });

  it("boosts CV chunks when distances are close", () => {
    const rows: ChunkRow[] = [
      {
        content: "thin about",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.31,
      },
      {
        content: "cv languages",
        source_path: CV_SOURCE_PATH,
        chunk_index: 0,
        distance: 0.33,
      },
    ];
    expect(preferCvChunks(rows)[0]?.source_path).toBe(CV_SOURCE_PATH);
  });

  it("does not let a far CV chunk leapfrog a closer page", () => {
    const rows: ChunkRow[] = [
      { content: "nearest", source_path: "about.md", chunk_index: 0, distance: 0.1 },
      {
        content: "closer page",
        source_path: "work/wordkeep.md",
        chunk_index: 0,
        distance: 0.16,
      },
      {
        content: "far cv",
        source_path: CV_SOURCE_PATH,
        chunk_index: 2,
        distance: 0.22,
      },
    ];
    expect(preferCvChunks(rows).map((row) => row.source_path)).toEqual([
      "about.md",
      "work/wordkeep.md",
      CV_SOURCE_PATH,
    ]);
  });

  it("breaks an RRF tie toward the list that actually matched the terms", () => {
    const fused = reciprocalRankFusion(
      [
        [
          {
            key: "about.md::0",
            row: {
              content: "Email Marc when available",
              source_path: "about.md",
              chunk_index: 0,
              tokenHits: 0,
              distance: 0.2,
            },
          },
        ],
        [
          {
            key: "experience.md::1",
            row: {
              content: "Open to remote roles",
              source_path: "experience.md",
              chunk_index: 1,
              tokenHits: 3,
              distance: 0,
            },
          },
        ],
      ],
      2,
    );
    expect(fused[0]?.source_path).toBe("experience.md");
  });
});
