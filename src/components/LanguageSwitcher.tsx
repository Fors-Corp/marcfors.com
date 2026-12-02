import { Flag } from "@/components/Flag";
import { LocalePersist } from "@/components/LocalePersist";
import type { Locale } from "@/lib/locale";
import { LOCALE_CODES, LOCALE_LABELS, LOCALES, withLocale } from "@/lib/locale";

/**
 * Server-rendered language menu. The `<summary>` and locale links are always in
 * the HTML (e2e opens `.langs-menu > summary` immediately). Persistence on click
 * lives in {@link LocalePersist}, which *is* the `.chrome-menu-panel` so the
 * open-state CSS child selector still matches.
 */
export function LanguageSwitcher({
  locale,
  langLabel,
  pathRest = "/",
}: {
  locale: Locale;
  langLabel: string;
  /** Path after the locale prefix, e.g. `/ask` or `/work/wordkeep`. */
  pathRest?: string;
}) {
  return (
    <details className="chrome-menu langs-menu">
      <summary
        className="chrome-menu-trigger"
        aria-label={`${langLabel}: ${LOCALE_CODES[locale]}`}
      >
        <Flag locale={locale} className="flag" />
        <span className="lang-code">{LOCALE_CODES[locale]}</span>
      </summary>
      <LocalePersist langLabel={langLabel}>
        {LOCALES.map((code) => (
          <a
            key={code}
            href={withLocale(code, pathRest)}
            lang={code}
            hrefLang={code}
            data-locale={code}
            aria-label={`${LOCALE_CODES[code]} · ${LOCALE_LABELS[code]}`}
            aria-current={locale === code ? "page" : undefined}
          >
            <Flag locale={code} className="flag" />
            <span className="lang-code">{LOCALE_CODES[code]}</span>
            <span className="lang-name">{LOCALE_LABELS[code]}</span>
          </a>
        ))}
      </LocalePersist>
    </details>
  );
}
