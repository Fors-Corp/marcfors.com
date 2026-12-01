import { ContributionCount } from "@/components/ContributionCount";
import { Emphasize } from "@/components/Emphasize";
import { fillActivityStats, githubStats } from "@/lib/githubStats";
import type { Locale } from "@/lib/locale";

/** Role prose. `{contributions}` is the live trailing-year total; other tokens use the CV snapshot. */
export function RoleParagraph({
  body,
  locale,
  phrases,
}: {
  body: string;
  locale: Locale;
  phrases: readonly string[];
}) {
  const [before, after] = body.split("{contributions}");
  if (after === undefined) {
    return (
      <p>
        <Emphasize text={fillActivityStats(before, locale)} phrases={phrases} />
      </p>
    );
  }
  return (
    <p>
      <Emphasize text={fillActivityStats(before, locale)} phrases={phrases} />
      <ContributionCount locale={locale} fallback={githubStats.contributions} />
      <Emphasize text={fillActivityStats(after, locale)} phrases={phrases} />
    </p>
  );
}
