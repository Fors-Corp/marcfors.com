/**
 * Inert theme-menu chrome shown until {@link ThemeSwitcher} mounts after the
 * mobile TBT window. Matches the real trigger so the header does not jump.
 */
export function ThemeSwitcherFallback({
  label,
  name,
}: {
  label: string;
  name: string;
}) {
  return (
    <details className="chrome-menu themes-menu">
      <summary className="chrome-menu-trigger" aria-label={`${label}: ${name}`}>
        <span className="theme-swatch theme-dot-system" aria-hidden="true" />
        <span className="chrome-menu-label">{name}</span>
      </summary>
    </details>
  );
}
