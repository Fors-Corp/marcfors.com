import type { Locale } from "@/lib/locale";

/**
 * Tiny flags for the language switcher — one per locale. Simplified to read at
 * ~18px; `en` is the Union Jack, `ca` the Catalan senyera. Decorative only: the
 * switcher link carries the accessible name, so each image has an empty alt.
 *
 * Flags are national symbols, so they keep their true colours in every theme
 * (an exception to the atlas palette). They ship as `data:` SVG images, not
 * inline `<svg>`: browser forced-dark modes (Chrome Auto Dark Mode, Dark
 * Reader, Safari dark extensions) rewrite inline SVG fills and turned red/yellow
 * into pink/brown. Replaced images are left alone by those tools, and the
 * `.flag` CSS adds `color-scheme: only light` to opt out of Chrome's image
 * darkening too. Still zero network requests, so the Perf-100 gate is unchanged.
 */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- inline data: SVG, nothing to optimise
    <img
      className={className}
      src={FLAG_SRC[locale]}
      alt=""
      width={18}
      height={18}
      decoding="sync"
      draggable={false}
      data-flag={locale}
    />
  );
}

/** True flag colours, keyed by locale (exported for tests). */
export const FLAG_SVG: Record<Locale, string> = {
  en:
    '<rect width="24" height="16" fill="#012169"/>' +
    '<path d="M0 0 24 16M24 0 0 16" stroke="#fff" stroke-width="3.2"/>' +
    '<path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.6"/>' +
    '<path d="M12 0V16M0 8H24" stroke="#fff" stroke-width="5.3"/>' +
    '<path d="M12 0V16M0 8H24" stroke="#C8102E" stroke-width="3.2"/>',
  es:
    '<rect width="24" height="16" fill="#AA151B"/>' +
    '<rect y="4" width="24" height="8" fill="#F1BF00"/>',
  ca:
    '<rect width="24" height="16" fill="#FCDD09"/>' +
    '<rect y="1.778" width="24" height="1.778" fill="#DA121A"/>' +
    '<rect y="5.333" width="24" height="1.778" fill="#DA121A"/>' +
    '<rect y="8.889" width="24" height="1.778" fill="#DA121A"/>' +
    '<rect y="12.444" width="24" height="1.778" fill="#DA121A"/>',
  it:
    '<rect width="24" height="16" fill="#fff"/>' +
    '<rect width="8" height="16" fill="#009246"/>' +
    '<rect x="16" width="8" height="16" fill="#CE2B37"/>',
  pt:
    '<rect width="24" height="16" fill="#DA291C"/>' +
    '<rect width="9.6" height="16" fill="#046A38"/>' +
    '<circle cx="9.6" cy="8" r="3" fill="#FFE900" stroke="#fff" stroke-width="0.5"/>' +
    '<circle cx="9.6" cy="8" r="1.3" fill="#DA291C"/>',
  de:
    '<rect width="24" height="16" fill="#000"/>' +
    '<rect y="5.333" width="24" height="5.334" fill="#DD0000"/>' +
    '<rect y="10.667" width="24" height="5.333" fill="#FFCE00"/>',
  fr:
    '<rect width="24" height="16" fill="#fff"/>' +
    '<rect width="8" height="16" fill="#0055A4"/>' +
    '<rect x="16" width="8" height="16" fill="#EF4135"/>',
};

const toDataUri = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice">${body}</svg>`,
  )}`;

const FLAG_SRC = Object.fromEntries(
  Object.entries(FLAG_SVG).map(([locale, body]) => [locale, toDataUri(body)]),
) as Record<Locale, string>;
