import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { careerBreak } from "@/data/copy";
import { sumTrailingYear } from "@/lib/contributionYear";
import { fillActivityStats, githubStats, parseGithubStats } from "@/lib/githubStats";
import { LOCALES } from "@/lib/locale";

describe("github stats snapshot", () => {
  it("is the public marcfs31 account, with counts the copy does not freeze", () => {
    expect(githubStats.user).toBe("marcfs31");
    expect(githubStats.contributions).toBeGreaterThan(0);
    for (const locale of LOCALES) {
      const engineer = careerBreak[locale][1].body;
      expect(engineer, locale).toContain("{contributions}");
      expect(engineer, locale).not.toContain(String(githubStats.contributions));
    }
  });

  it("fills locale copy from the snapshot and rejects another user", () => {
    expect(fillActivityStats("{contributions} contributions", "en", {
      user: "marcfs31",
      contributions: 4507,
      pullRequests: 12,
      merged: 9,
      repositories: 3,
    })).toBe("4,507 contributions");
    expect(fillActivityStats("{pullRequests} ({merged}) / {repositories}", "de", {
      user: "marcfs31",
      contributions: 1,
      pullRequests: 1200,
      merged: 8,
      repositories: 4,
    })).toBe("1.200 (8) / 4");
    expect(() => parseGithubStats({ user: "marfs31", contributions: 1, pullRequests: 1, merged: 1, repositories: 1 })).toThrow(/marcfs31/);
  });

  it("stays in step with the Ask corpus clause cv:update rewrites", () => {
    const experience = readFileSync("corpus/experience.md", "utf8");
    const formatted = new Intl.NumberFormat("en-US").format(githubStats.contributions);
    expect(experience).toContain(`${formatted} GitHub contributions in the past year`);
    expect(experience).toContain(
      `${githubStats.pullRequests} pull requests (${githubStats.merged} merged) across ${githubStats.repositories} repositories`,
    );
    expect(experience).not.toContain("5,768");
    expect(experience).not.toContain("5768");
  });
});

describe("trailing contribution year", () => {
  it("sums 365 days and ignores the calendar's padding days", () => {
    const end = new Date(Date.UTC(2026, 11, 1));
    const days = Array.from({ length: 370 }, (_, index) => {
      const date = new Date(end);
      date.setUTCDate(date.getUTCDate() - (369 - index));
      return { date: date.toISOString().slice(0, 10), count: 1 };
    });
    expect(sumTrailingYear(days, end)).toBe(365);
  });
});
