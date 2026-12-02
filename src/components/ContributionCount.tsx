"use client";

import { useEffect, useState } from "react";
import { sumTrailingYear } from "@/lib/contributionYear";
import type { Locale } from "@/lib/locale";

/**
 * Renders the CV snapshot immediately, then replaces it with the trailing-year
 * total from the same public calendar the activity chart uses (marcfs31).
 * Homepage mounts this through {@link DeskBootstrap} after the shared defer
 * gate so the fetch island stays off the first client graph / mobile TBT window.
 */
export function ContributionCount({ locale, fallback }: { locale: Locale; fallback: number }) {
  const [count, setCount] = useState(fallback);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/github-activity", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const body = await response.json() as { calendar?: { date: string; count: number }[] | null };
        if (!body.calendar?.length) return;
        const total = sumTrailingYear(body.calendar);
        if (Number.isSafeInteger(total) && total > 0) setCount(total);
      })
      .catch(() => {
        /* Keep the snapshot from cv:update. */
      });
    return () => controller.abort();
  }, []);

  return (
    <span className="contribution-count">
      {new Intl.NumberFormat(locale).format(count)}
    </span>
  );
}
