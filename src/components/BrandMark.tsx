/**
 * The marcfors.com logo: the "MF ligature". An M and the Fors Corp monogram F
 * (Fors-Corp/fors-design-system, assets/brand/svg/fors_monogram.svg) share one
 * stem, on the Fors lockup's -12° slant. Ink takes `currentColor`; the Fors blue
 * slash maps to `--brass`, the atlas chart blue, so the mark follows every theme.
 * Decorative: the brand link beside it names the site in text.
 */
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 112 60" aria-hidden="true" focusable="false">
      <g transform="translate(12.8,0) skewX(-12)">
        <polygon
          fill="currentColor"
          points="0,60 0,0 12,0 30,22 48,0 60,0 60,60 48,60 48,22 30,44 12,22 12,60"
        />
        <g transform="translate(48,0) scale(0.484)">
          <g fill="currentColor">
            <polygon points="0,0 74,0 74,24 24,24 24,108 0,124" />
            <polygon points="24,48 80,48 72,72 24,72" />
          </g>
          <polygon fill="var(--brass)" points="82,0 104,0 96,24 82,24" />
        </g>
      </g>
    </svg>
  );
}
