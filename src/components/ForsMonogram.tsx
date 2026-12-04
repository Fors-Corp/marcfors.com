/**
 * The Fors Corp monogram, from the Fors Design System brand assets
 * (Fors-Corp/fors-design-system, assets/brand/svg/fors_monogram.svg). Same
 * geometry; the ink strokes take `currentColor` and the brand-blue tick maps to
 * `--brass`, the atlas chart blue, so the mark follows every theme. Decorative:
 * the card or heading beside it names Fors Corp in text.
 */
export function ForsMonogram({ className = "project-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="8 8 134 128" aria-hidden="true" focusable="false">
      <g transform="translate(36,10) skewX(-12)">
        <g fill="currentColor">
          <polygon points="0,0 74,0 74,24 24,24 24,108 0,124" />
          <polygon points="24,48 80,48 72,72 24,72" />
        </g>
        <polygon fill="var(--brass)" points="82,0 104,0 96,24 82,24" />
      </g>
    </svg>
  );
}
