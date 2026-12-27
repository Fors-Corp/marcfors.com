/**
 * List Ask seed documents: curated corpus markdown, the site's own copy, one CV extract.
 * Kept free of embedding imports so unit tests stay light.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { splitText } from "./chunk.js";
import { loadCvExtract } from "./extractCv.js";
import { siteDocument } from "./siteDocs.js";

export type SeedDocument = {
  sourcePath: string;
  text: string;
};

/**
 * Chunks of one document. Every chunk after the first repeats the title, so
 * "The lexicon lives in IndexedDB" still says it is about Wordkeep.
 */
export function chunkDocument(
  doc: SeedDocument,
  chunkSize: number,
  overlap: number,
): string[] {
  const title = /^#\s+(.+)$/m.exec(doc.text)?.[1]?.trim();
  return splitText(doc.text, chunkSize, overlap).map((part, index) =>
    index === 0 || !title ? part : `# ${title}\n\n${part}`,
  );
}

async function listMarkdownFiles(dir: string, base = dir): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMarkdownFiles(full, base)));
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name === "ATTRIBUTION") continue;
    if (!/\.(md|txt)$/i.test(entry.name)) continue;
    files.push(path.relative(base, full));
  }
  return files.sort();
}

export async function collectSeedDocuments(
  projectRoot: string,
): Promise<SeedDocument[]> {
  const dir = path.join(projectRoot, "corpus");
  const corpusStat = await stat(dir).catch(() => null);
  if (!corpusStat?.isDirectory()) {
    throw new Error(`corpus directory missing: ${dir}`);
  }

  const relativePaths = await listMarkdownFiles(dir);
  if (relativePaths.length === 0) {
    throw new Error("corpus/ has no .md/.txt files to seed");
  }

  const docs: SeedDocument[] = [];
  for (const relative of relativePaths) {
    const absolute = path.join(dir, relative);
    const text = await readFile(absolute, "utf8");
    docs.push({
      sourcePath: relative.split(path.sep).join("/"),
      text,
    });
  }

  docs.push(siteDocument());

  const cv = await loadCvExtract(projectRoot);
  docs.push({ sourcePath: cv.sourcePath, text: cv.text });
  return docs;
}
