/**
 * The Fors Corp horizontal lockup (monogram + FORS + Corp), from the Fors Design
 * System brand assets (Fors-Corp/fors-design-system, assets/brand/svg/fors_lockup.svg).
 * Same geometry, cropped to the artwork; the letterforms take `currentColor` and
 * the brand-blue slash maps to `--brass`, the atlas chart blue, like
 * `ForsMonogram`. Decorative: the link around it carries the name.
 */
export function ForsLockup({ className = "fors-lockup" }: { className?: string }) {
  return (
    <svg className={className} viewBox="16 13 352 77" aria-hidden="true" focusable="false">
      <g fillRule="evenodd" transform="translate(-200,-312)">
        <g transform="translate(231.2,325.5) scale(1.15) skewX(-12)">
          <g transform="scale(0.484)">
            <g fill="currentColor">
              <polygon points="0,0 74,0 74,24 24,24 24,108 0,124" />
              <polygon points="24,48 80,48 72,72 24,72" />
            </g>
            <polygon fill="var(--brass)" points="82,0 104,0 96,24 82,24" />
          </g>
          <g fill="currentColor">
            <path d="M74,0 L108,0 L108,48 L96,60 L62,60 L62,12 Z M74,12 L96,12 L96,48 L74,48 Z" />
            <polygon points="120,0 132,0 132,52 120,60" />
            <path d="M132,0 L152,0 L164,12 L164,28 L152,40 L132,40 Z M132,12 L152,12 L152,28 L132,28 Z" />
            <polygon points="142,40 155,40 166,60 153,60" />
            <polygon points="188,0 220,0 220,12 188,12 188,24 208,24 220,36 220,48 208,60 176,60 176,48 208,48 208,36 188,36 176,24 176,12" />
          </g>
        </g>
        <g fill="currentColor" transform="translate(503,377.5) scale(0.55) skewX(-12)">
          <polygon points="6,0 22,0 22,6 6,6 6,24 22,24 22,30 0,30 0,6" />
          <path d="M40,0 L56,0 L56,24 L50,30 L34,30 L34,6 Z M40,6 L50,6 L50,24 L40,24 Z" />
          <polygon points="68,0 80,0 86,6 86,12 80,12 80,6 74,6 74,30 68,30" />
          <polygon points="96,0 102,0 102,38 96,44" />
          <path d="M102,0 L112,0 L118,6 L118,24 L112,30 L102,30 Z M102,6 L112,6 L112,24 L102,24 Z" />
        </g>
      </g>
    </svg>
  );
}
