"use client";

import type { ReactNode } from "react";
import { isLocale } from "@/lib/locale";
import { writeLocale } from "@/lib/prefs";

/**
 * The language-menu panel itself (must be a direct child of `<details.chrome-menu>`
 * so `.chrome-menu[open] > .chrome-menu-panel` reveals it). Also persists the
 * chosen locale on click via event delegation — one island, not seven next/link
 * hydrations.
 */
export function LocalePersist({
  langLabel,
  children,
}: {
  langLabel: string;
  children: ReactNode;
}) {
  return (
    <div
      className="chrome-menu-panel langs"
      role="group"
      aria-label={langLabel}
      onClick={(event) => {
        const target = (event.target as HTMLElement | null)?.closest("a[data-locale]");
        if (!(target instanceof HTMLAnchorElement)) return;
        const code = target.dataset.locale;
        if (isLocale(code)) writeLocale(code);
      }}
    >
      {children}
    </div>
  );
}
