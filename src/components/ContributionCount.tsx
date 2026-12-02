import type { Locale } from "@/lib/locale";

/**
 * Server-rendered contribution total from the CV snapshot (`npm run cv:update`).
 * A client fetch used to refresh this from `/api/github-activity`, but that
 * island sat on the homepage’s first client graph and burned mobile TBT. The
 * deferred GitHub activity chart still shows the live calendar below.
 */
export function ContributionCount({ locale, fallback }: { locale: Locale; fallback: number }) {
  return (
    <span className="contribution-count">
      {new Intl.NumberFormat(locale).format(fallback)}
    </span>
  );
}
