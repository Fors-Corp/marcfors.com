import { SITE_NAME } from "@/lib/site";

/**
 * "MARC FORS" drawn in the Fors letterforms, the same chamfered 12-unit strokes
 * and -12° slant as the MF ligature (BrandMark) and the Fors Corp lockup. The
 * glyphs are paths (no web font, nothing to load); they take `currentColor`.
 * The name stays real text in a visually hidden span, so headings, link names,
 * search engines and copy-paste still read "Marc Fors".
 */
const GLYPHS: { x: number; d: string }[] = [
  // M
  { x: 0, d: "M0,60 L0,0 L12,0 L30,22 L48,0 L60,0 L60,60 L48,60 L48,22 L30,44 L12,22 L12,60 Z" },
  // A
  { x: 70, d: "M0,60 L0,12 L12,0 L48,0 L48,60 L36,60 L36,38 L12,38 L12,60 Z M12,12 L36,12 L36,26 L12,26 Z" },
  // R
  {
    x: 128,
    d: "M0,0 L12,0 L12,52 L0,60 Z M12,0 L32,0 L44,12 L44,28 L32,40 L12,40 Z M12,12 L32,12 L32,28 L12,28 Z M22,40 L35,40 L46,60 L33,60 Z",
  },
  // C
  { x: 184, d: "M12,0 L44,0 L44,12 L12,12 L12,48 L44,48 L44,60 L12,60 L0,48 L0,12 Z" },
  // F: the Fors monogram F at cap height, without the slash
  { x: 258, d: "M0,0 L35.8,0 L35.8,11.6 L11.6,11.6 L11.6,52.3 L0,60 Z M11.6,23.2 L38.7,23.2 L34.8,34.8 L11.6,34.8 Z" },
  // O
  { x: 306, d: "M12,0 L46,0 L46,48 L34,60 L0,60 L0,12 Z M12,12 L34,12 L34,48 L12,48 Z" },
  // R
  {
    x: 362,
    d: "M0,0 L12,0 L12,52 L0,60 Z M12,0 L32,0 L44,12 L44,28 L32,40 L12,40 Z M12,12 L32,12 L32,28 L12,28 Z M22,40 L35,40 L46,60 L33,60 Z",
  },
  // S
  { x: 418, d: "M12,0 L44,0 L44,12 L12,12 L12,24 L32,24 L44,36 L44,48 L32,60 L0,60 L0,48 L32,48 L32,36 L12,36 L0,24 L0,12 Z" },
];

export function NameWordmark({ className = "name-wordmark" }: { className?: string }) {
  return (
    <>
      <svg className={className} viewBox="0 0 475 60" aria-hidden="true" focusable="false">
        <g fill="currentColor" fillRule="evenodd" transform="translate(12.8,0) skewX(-12)">
          {GLYPHS.map((g) => (
            <path key={g.x} transform={`translate(${g.x},0)`} d={g.d} />
          ))}
        </g>
      </svg>
      <span className="sr-only">{SITE_NAME}</span>
    </>
  );
}
