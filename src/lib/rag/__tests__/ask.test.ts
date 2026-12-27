import { describe, expect, it } from "vitest";
import { REFUSAL } from "@/lib/rag/constants";
import { citationsForAnswer, groundedAsk } from "@/lib/rag/ask";
import type { ChunkRow } from "@/lib/rag/types";

const rows: ChunkRow[] = [
  {
    content: "Wordkeep teaches languages.",
    source_path: "projects.md",
    chunk_index: 0,
    distance: 0.2,
  },
  {
    content: "Marc is based in Barcelona.",
    source_path: "about.md",
    chunk_index: 1,
    distance: 0.3,
  },
];

describe("citationsForAnswer", () => {
  it("returns no citations on the fixed abstain", () => {
    expect(citationsForAnswer(REFUSAL, rows)).toEqual([]);
  });

  it("prefers sources mentioned in the answer", () => {
    const cited = citationsForAnswer("See about.md for location.", rows);
    expect(cited).toHaveLength(1);
    expect(cited[0]?.source_path).toBe("about.md");
  });

  it("returns no citations when the answer names none of the retrieved paths", () => {
    // Fail-closed: do not decorate uncited prose with every retrieved row
    // (aligned with embedded-rag citationsFromMentions).
    const cited = citationsForAnswer("Marc builds language apps.", rows);
    expect(cited).toEqual([]);
  });

  it("does not cite a shorter path that only appears inside a longer one", () => {
    const nested: ChunkRow[] = [
      ...rows,
      {
        content: "Case study.",
        source_path: "work/about.md",
        chunk_index: 2,
        distance: 0.15,
      },
    ];
    const cited = citationsForAnswer("Details are in work/about.md.", nested);
    expect(cited.map((row) => row.source_path)).toEqual(["work/about.md"]);
  });

  it("still cites a path that ends a sentence", () => {
    const cited = citationsForAnswer("Marc is based in Barcelona (about.md).", rows);
    expect(cited.map((row) => row.source_path)).toEqual(["about.md"]);
  });

  it("does not cite a path that is only a prefix of a longer token", () => {
    const cited = citationsForAnswer("See about.mdx and my-about.md.", rows);
    expect(cited).toEqual([]);
  });

  it("cites a later exact path after skipping a longer token", () => {
    const cited = citationsForAnswer("Skip my-about.md.bak, then see about.md", rows);
    expect(cited.map((row) => row.source_path)).toEqual(["about.md"]);
  });
});

describe("citations of one source", () => {
  it("cites a page once and accepts the bare CV file name", () => {
    const cv = (chunk_index: number): ChunkRow => ({
      content: "CV",
      source_path: "cv/marc-fors-cv.pdf",
      chunk_index,
      distance: 0,
    });
    const cited = citationsForAnswer("Seven years (marc-fors-cv.pdf).", [cv(0), cv(1), cv(2)]);
    expect(cited).toHaveLength(1);
    expect(cited[0]?.source_path).toBe("cv/marc-fors-cv.pdf");
  });
});

describe("groundedAsk", () => {
  it("keeps the fixed abstain and returns no citations", () => {
    expect(groundedAsk(REFUSAL, rows)).toEqual({ answer: REFUSAL, citations: [] });
  });

  it("keeps an answer that names a retrieved path", () => {
    const result = groundedAsk("See about.md for location.", rows);
    expect(result.answer).toBe("See about.md for location.");
    expect(result.citations.map((row) => row.source_path)).toEqual(["about.md"]);
  });

  it("replaces prose that names no retrieved source with the fixed abstain", () => {
    expect(groundedAsk("Marc builds language apps.", rows)).toEqual({
      answer: REFUSAL,
      citations: [],
    });
  });

  it("abstains when the only named path was not retrieved", () => {
    expect(groundedAsk("See secret.md for that.", rows)).toEqual({
      answer: REFUSAL,
      citations: [],
    });
  });
});
