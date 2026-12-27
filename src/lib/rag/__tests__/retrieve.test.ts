import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = {
  content: string;
  source_path: string;
  chunk_index: number;
  distance?: number;
};

const state = vi.hoisted(() => ({
  vector: [] as Row[],
  sources: [] as Row[],
  lexical: [] as Row[],
  patterns: [] as string[],
  sourceLimit: 0,
  lexicalLimits: [] as number[],
}));

const sql = vi.hoisted(() => vi.fn());

vi.mock("@/lib/rag/db", () => ({
  getSql: () => sql,
}));

vi.mock("@/lib/rag/embed", () => ({
  embedText: vi.fn(async () => [0, 1]),
  vectorLiteral: () => "[0,1]",
}));

import { embedText } from "@/lib/rag/embed";
import { CV_SOURCE_PATH } from "@/lib/rag/lexical";
import { retrieve } from "@/lib/rag/retrieve";

function reset() {
  state.vector = [];
  state.sources = [];
  state.lexical = [];
  state.patterns = [];
  state.sourceLimit = 0;
  state.lexicalLimits = [];
}

sql.mockImplementation(async (strings: TemplateStringsArray, ...values: unknown[]) => {
  const text = strings.join(" ");
  if (text.includes("<=>")) return state.vector;
  if (text.includes("ANY") && !text.includes("ILIKE")) {
    const limit = values.filter((value): value is number => typeof value === "number").at(-1);
    state.sourceLimit = limit ?? state.sources.length;
    return state.sources.slice(0, state.sourceLimit);
  }
  if (text.toLowerCase().includes("ilike")) {
    const patterns = values
      .flat()
      .filter((value): value is string => typeof value === "string" && value.includes("%"));
    state.patterns.push(...new Set(patterns));
    const limit = values.filter((value): value is number => typeof value === "number").at(-1);
    const capped = limit ?? state.lexical.length;
    state.lexicalLimits.push(capped);
    return state.lexical.slice(0, capped);
  }
  return [];
});

beforeEach(() => {
  reset();
  sql.mockClear();
});

describe("retrieve quality", () => {
  it("answers from exact terms when the embedding model cannot load", async () => {
    vi.mocked(embedText).mockRejectedValueOnce(new Error("no model"));
    state.lexical = [
      { content: "Based in Barcelona, Spain.", source_path: "about.md", chunk_index: 0 },
    ];
    const rows = await retrieve("¿Dónde vive Marc?");
    expect(rows.map((row) => row.source_path)).toEqual(["about.md"]);
  });

  it("still fails when neither channel has anything", async () => {
    vi.mocked(embedText).mockRejectedValueOnce(new Error("no model"));
    await expect(retrieve("¿Dónde vive Marc?")).rejects.toThrow("no model");
  });

  it("leads with the page the question names", async () => {
    state.vector = Array.from({ length: 8 }, (_, index) => ({
      content: `AI systems, part ${index}.`,
      source_path: "about.md",
      chunk_index: index,
      distance: 0.4 + index / 100,
    }));
    state.lexical = [
      ...state.vector,
      { content: "A C99 inference engine.", source_path: "work/kevin-ai.md", chunk_index: 0 },
    ];
    const rows = await retrieve("What is Kevin AI?");
    expect(rows[0]?.source_path).toBe("work/kevin-ai.md");
  });

  it("ranks a named CV toward the chunk that answers, including later chunks", async () => {
    state.sources = Array.from({ length: 12 }, (_, index) => ({
      content: index === 10 ? "Wordkeep ships a personal lexicon." : `CV section ${index}`,
      source_path: CV_SOURCE_PATH,
      chunk_index: index,
    }));

    const rows = await retrieve("What does marc-fors-cv.pdf say about Wordkeep?");

    expect(state.sourceLimit).toBeGreaterThanOrEqual(12);
    expect(rows[0]?.chunk_index).toBe(10);
    expect(rows[0]?.content).toMatch(/Wordkeep/);
  });

  it("ranks Lebenslauf questions against the CV instead of the first chunks", async () => {
    state.sources = Array.from({ length: 12 }, (_, index) => ({
      content: index === 10 ? "Wordkeep ships a personal lexicon." : `CV section ${index}`,
      source_path: CV_SOURCE_PATH,
      chunk_index: index,
    }));
    state.vector = [];

    const rows = await retrieve("Was steht im Lebenslauf über Wordkeep?");

    expect(rows[0]?.source_path).toBe(CV_SOURCE_PATH);
    expect(rows[0]?.chunk_index).toBe(10);
  });

  it("folds accents in lexical patterns and ranks the case study ahead of the index", async () => {
    state.vector = [
      {
        content: "Night cartography and phosphor edges.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.2,
      },
    ];
    state.lexical = [
      { content: "See Wordkeep.", source_path: "projects.md", chunk_index: 0 },
      { content: "Skills include TypeScript.", source_path: "skills.md", chunk_index: 0 },
      { content: "Another index card.", source_path: "contact.md", chunk_index: 0 },
      { content: "Education line.", source_path: "education.md", chunk_index: 0 },
      { content: "Experience line.", source_path: "experience.md", chunk_index: 0 },
      { content: "Privacy line.", source_path: "privacy.md", chunk_index: 0 },
      { content: "Trace line.", source_path: "trace-theater.md", chunk_index: 0 },
      { content: "Fileshelf line.", source_path: "projects/fileshelf.md", chunk_index: 0 },
      {
        content: "Wordkeep case study: lexicon, phrases, and review.",
        source_path: "work/wordkeep.md",
        chunk_index: 0,
      },
    ];

    const rows = await retrieve("¿Dónde está Wordkeep?");

    expect(state.lexicalLimits.every((limit) => limit >= state.lexical.length)).toBe(true);
    expect(state.patterns.length).toBeGreaterThan(0);
    for (const pattern of state.patterns) {
      expect(pattern).toBe(pattern.normalize("NFD").replace(/\p{M}/gu, ""));
    }
    expect(rows[0]?.source_path).toBe("work/wordkeep.md");
  });

  it("drops vector hits outside the distance gate when lexical has the fact", async () => {
    state.vector = [
      {
        content: "Marc builds design systems.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.9,
      },
      {
        content: "A remote demo.",
        source_path: "work/trace.md",
        chunk_index: 0,
        distance: 0.91,
      },
    ];
    state.lexical = [
      {
        content: "Open to remote roles and AI engineering roles.",
        source_path: "experience.md",
        chunk_index: 1,
      },
    ];

    const rows = await retrieve("Is Marc open to remote roles?");

    expect(rows.map((row) => row.source_path)).toEqual(["experience.md"]);
  });

  it("does not treat words split across chunks as covering the question", async () => {
    state.vector = [
      {
        content: "Marc builds design systems.",
        source_path: "about.md",
        chunk_index: 0,
        distance: 0.2,
      },
      {
        content: "A remote demo.",
        source_path: "work/trace.md",
        chunk_index: 0,
        distance: 0.22,
      },
    ];
    state.lexical = [
      {
        content: "Open to remote roles and AI engineering roles.",
        source_path: "experience.md",
        chunk_index: 1,
      },
    ];

    const rows = await retrieve("Is Marc open to remote roles?");

    expect(rows[0]?.source_path).toBe("experience.md");
  });

  it("keeps an in-gate chunk that already states the fact", async () => {
    state.vector = [
      {
        content: "Open to remote roles and AI engineering roles.",
        source_path: "experience.md",
        chunk_index: 1,
        distance: 0.2,
      },
    ];

    const rows = await retrieve("Is Marc open to remote roles?");

    expect(state.patterns).toEqual([]);
    expect(rows.map((row) => row.source_path)).toEqual(["experience.md"]);
  });
});
