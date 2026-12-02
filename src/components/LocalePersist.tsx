"use client";

import type { ReactNode } from "react";
import { isLocale } from "@/lib/locale";
import { writeLocale } from "@/lib/prefs";

/**
 * One client island for the language menu: persist the chosen locale on click
 * via event delegation. Links themselves stay server-rendered `<a>` tags so the
 * homepage does not hydrate seven next/link islands into the mobile TBT window.
 */
export function LocalePersist({ children }: { children: ReactNode }) {
  return (
    <div
      role="presentation"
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
