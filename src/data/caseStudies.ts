import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import type { Locale } from "@/lib/locale";

/**
 * Case-study prose lives in content/work/<slug>/<locale>.mdx — one MDX file
 * per locale, each self-contained with its own YAML frontmatter (so a study
 * can be added or edited by touching files in one directory, no TS object to
 * keep in sync). This module reads only the frontmatter, via yaml, so
 * listing/linking/metadata never has to compile MDX to JSX. The prose body is
 * loaded separately, with a dynamic `import()`, by whatever renders it.
 */

const CONTENT_ROOT = path.join(process.cwd(), "content", "work");
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export type CaseStudyFrontmatter = {
  project: string;
  stack: string[];
  live?: string;
  repo?: string;
  order: number;
  /** Short, locale-specific summary — feeds <meta description> and OG tags. */
  description: string;
  /** Caption of the product screenshot; present exactly when `public/work/<slug>-<width>.webp` exists. */
  shot?: string;
};

export type CaseStudy = CaseStudyFrontmatter & { slug: string };

function isCaseStudyFrontmatter(value: unknown): value is CaseStudyFrontmatter {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.project === "string" &&
    Array.isArray(row.stack) &&
    row.stack.every((item) => typeof item === "string") &&
    (row.live === undefined || typeof row.live === "string") &&
    (row.repo === undefined || typeof row.repo === "string") &&
    typeof row.order === "number" &&
    typeof row.description === "string" &&
    (row.shot === undefined || typeof row.shot === "string")
  );
}

function readCaseStudyFile(file: string): { frontmatter: unknown; body: string } {
  const source = fs.readFileSync(file, "utf8");
  const match = source.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error(`${path.relative(process.cwd(), file)}: missing frontmatter`);
  }
  return {
    frontmatter: parseYaml(match[1]),
    body: match[2].trim(),
  };
}

/** Every case-study slug, sorted by its English frontmatter's `order`. */
export function listCaseStudySlugs(): string[] {
  const slugs = fs.readdirSync(CONTENT_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  return slugs.sort((a, b) => {
    const orderOf = (slug: string) => caseStudyBySlug(slug, "en")?.order ?? 0;
    return orderOf(a) - orderOf(b);
  });
}

/** Reads and validates one slug's frontmatter for one locale. */
export function caseStudyBySlug(slug: string, locale: Locale): CaseStudy | undefined {
  const file = path.join(CONTENT_ROOT, slug, `${locale}.mdx`);
  if (!fs.existsSync(file)) return undefined;
  const { frontmatter } = readCaseStudyFile(file);
  if (!isCaseStudyFrontmatter(frontmatter)) {
    throw new Error(`content/work/${slug}/${locale}.mdx: frontmatter doesn't match CaseStudyFrontmatter`);
  }
  return { slug, ...frontmatter };
}

/**
 * The raw MDX prose body (frontmatter stripped, not compiled) — used only to
 * check a locale's body was actually translated, not left as a copy of the
 * English source.
 */
export function caseStudyBody(slug: string, locale: Locale): string | undefined {
  const file = path.join(CONTENT_ROOT, slug, `${locale}.mdx`);
  if (!fs.existsSync(file)) return undefined;
  return readCaseStudyFile(file).body;
}

/** Widths every screenshot is exported at, smallest first. */
export const SHOT_WIDTHS = [800, 1600] as const;

export function shotPath(slug: string, width: (typeof SHOT_WIDTHS)[number]): string {
  return `/work/${slug}-${width}.webp`;
}

/**
 * Pixel size of the largest screenshot, read from the lossy WebP header, so the
 * page reserves the right space without the numbers being typed anywhere.
 */
export function shotSize(slug: string): { width: number; height: number } {
  const largest = SHOT_WIDTHS[SHOT_WIDTHS.length - 1];
  const header = fs.readFileSync(path.join(process.cwd(), "public", shotPath(slug, largest))).subarray(0, 30);
  if (header.toString("latin1", 8, 16) !== "WEBPVP8 ") {
    throw new Error(`public${shotPath(slug, largest)}: not a lossy WebP`);
  }
  return { width: header.readUInt16LE(26) & 0x3fff, height: header.readUInt16LE(28) & 0x3fff };
}
