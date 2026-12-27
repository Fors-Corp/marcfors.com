import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import { ui } from "@/data/copy/en";
import { featured } from "@/data/projects";
import { SITE_URL } from "@/lib/site";

import { chunkDocument, collectSeedDocuments } from "./corpusDocs.js";
import { SITE_SOURCE_PATH, siteDocument } from "./siteDocs.js";
import { shouldSync } from "./sync-on-deploy.mjs";
import { syncIndex, type SyncOptions } from "./syncIndex.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** rag_chunks as a map, answering the three statements syncIndex sends. */
function fakeTable(initial: string[] = []) {
  const rows = new Map<string, string>(initial.map((id) => [id, "stale"]));
  const log: string[] = [];
  const sql: SyncOptions["sql"] = async (strings, ...values) => {
    const verb = strings.join("?").trim().split(/\s/)[0]!;
    log.push(verb);
    if (verb === "SELECT") return [...rows.keys()].map((id) => ({ id }));
    if (verb === "INSERT") rows.set(String(values[0]), String(values[1]));
    if (verb === "DELETE") for (const id of values[1] as string[]) rows.delete(id);
    return [];
  };
  return { rows, log, sql };
}

const base = {
  embed: vi.fn(async () => [0, 1]),
  documents: [
    { sourcePath: "a.md", text: "# A\n\nFirst." },
    { sourcePath: "b.md", text: "# B\n\nSecond." },
  ],
  modelId: "m",
  dimensions: 2,
  chunkSize: 800,
  chunkOverlap: 120,
};

describe("syncIndex", () => {
  it("adds new chunks before it removes stale ones", async () => {
    const table = fakeTable(["old"]);
    const result = await syncIndex({ ...base, sql: table.sql });
    expect(result).toEqual({ total: 2, added: 2, removed: 1 });
    expect([...table.rows.values()]).toEqual(["# A\n\nFirst.", "# B\n\nSecond."]);
    expect(table.log).toEqual(["SELECT", "INSERT", "INSERT", "DELETE"]);
  });

  it("embeds nothing when the site has not changed", async () => {
    const table = fakeTable();
    await syncIndex({ ...base, sql: table.sql });
    base.embed.mockClear();
    const again = await syncIndex({ ...base, sql: table.sql });
    expect(again).toEqual({ total: 2, added: 0, removed: 0 });
    expect(base.embed).not.toHaveBeenCalled();
  });

  it("keeps the old index when an embedding fails", async () => {
    const table = fakeTable(["old"]);
    const embed = async () => {
      throw new Error("no model");
    };
    await expect(syncIndex({ ...base, embed, sql: table.sql })).rejects.toThrow("no model");
    expect(table.rows.has("old")).toBe(true);
  });
});

describe("indexed documents", () => {
  it("repeats the title on later chunks", () => {
    const text = `# Wordkeep\n\n${Array.from({ length: 30 }, (_, i) => `Paragraph ${i}.`).join("\n\n")}`;
    const chunks = chunkDocument({ sourcePath: "work/wordkeep.md", text }, 120, 20);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((chunk) => chunk.startsWith("# Wordkeep"))).toBe(true);
  });

  it("indexes the copy the site renders", () => {
    const { sourcePath, text } = siteDocument();
    expect(sourcePath).toBe(SITE_SOURCE_PATH);
    for (const line of [ui.lede, ui.tagline, ui.seeking, ui.facts.openToValue, ui.signalLede, ...ui.roles]) {
      expect(text).toContain(line);
    }
    for (const page of ["/cv", "/ask", "/lab/trace", "/privacy"]) {
      expect(text).toContain(`${SITE_URL}${page}`);
    }
  });

  it("has a page for every case study on the site", async () => {
    const docs = await collectSeedDocuments(root);
    const paths = docs.map((doc) => doc.sourcePath);
    expect(paths.filter((item) => item === SITE_SOURCE_PATH)).toHaveLength(1);
    for (const project of featured) {
      if (project.caseStudy) expect(paths).toContain(`work/${project.caseStudy}.md`);
    }
  });
});

describe("shouldSync", () => {
  it("runs only for a production deploy that has the database", () => {
    expect(shouldSync({ VERCEL_ENV: "production", DATABASE_URL: "postgres://x" })).toBe(true);
    expect(shouldSync({ VERCEL_ENV: "production", POSTGRES_URL: "postgres://x" })).toBe(true);
    expect(shouldSync({ VERCEL_ENV: "production", DATABASE_URL: " " })).toBe(false);
    expect(shouldSync({ VERCEL_ENV: "preview", DATABASE_URL: "postgres://x" })).toBe(false);
    expect(shouldSync({})).toBe(false);
  });
});
