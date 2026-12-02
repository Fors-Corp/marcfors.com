import { DESK_DEFER } from "@/components/deskDefer";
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
  // Snapshot until DeskBootstrap mounts the live ContributionCount into this node.
  return (
    <p>
      <Emphasize text={fillActivityStats(before, locale)} phrases={phrases} />
      <span id={DESK_DEFER.contributions}>
        <span className="contribution-count">
          {new Intl.NumberFormat(locale).format(githubStats.contributions)}
        </span>
      </span>
      <Emphasize text={fillActivityStats(after, locale)} phrases={phrases} />
    </p>
  );
}
