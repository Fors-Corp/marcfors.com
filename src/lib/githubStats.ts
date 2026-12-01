import stats from "@/generated/github-stats.json";
import type { Locale } from "@/lib/locale";

export type GithubStats = {
  user: "marcfs31";
  contributions: number;
  pullRequests: number;
  merged: number;
  repositories: number;
};

function assertCount(value: unknown, label: string): number {
  if (!Number.isSafeInteger(value) || typeof value !== "number" || value < 0) {
    throw new Error(`Invalid GitHub stat ${label}`);
  }
  return value;
}

/** Snapshot written by `npm run cv:update`. The page also refreshes the contribution total live. */
export function parseGithubStats(value: unknown): GithubStats {
  const row = typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
  if (row.user !== "marcfs31") throw new Error("GitHub stats must be for marcfs31");
  return {
    user: "marcfs31",
    contributions: assertCount(row.contributions, "contributions"),
    pullRequests: assertCount(row.pullRequests, "pullRequests"),
    merged: assertCount(row.merged, "merged"),
    repositories: assertCount(row.repositories, "repositories"),
  };
}

export const githubStats = parseGithubStats(stats);

/** Fill `{contributions}` and the pull-request tokens. Copy never stores a frozen total. */
export function fillActivityStats(template: string, locale: Locale, source: GithubStats = githubStats): string {
  const number = new Intl.NumberFormat(locale);
  return template
    .replaceAll("{pullRequests}", number.format(source.pullRequests))
    .replaceAll("{merged}", number.format(source.merged))
    .replaceAll("{repositories}", number.format(source.repositories))
    .replaceAll("{contributions}", number.format(source.contributions));
}
