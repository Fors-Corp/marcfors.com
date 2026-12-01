"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";

/**
 * Code-split the canvas atlas off the first homepage JS. A sized stage keeps
 * layout stable while the chunk loads (see `.atlas-stage--loading` in CSS).
 *
 * Mount after `load` + idle so settle()+first draw do not stack on React
 * hydration inside the mobile TBT window. No multi-second post-load delay:
 * e2e asserts `.atlas-canvas` within 5s on the Wordkeep case study, and the
 * SignalBoard / GitHubActivity `DeferredMount` (8s) already covers the heavier
 * below-fold chunks. The canvas shell must appear promptly; simulation cost is
 * bounded inside WordAtlas (sync settle, no entrance rAF).
 */
const WordAtlasDynamic = dynamic(
  () => import("@/components/WordAtlas").then((mod) => mod.WordAtlas),
  {
    loading: () => <div className="atlas-stage atlas-stage--loading" aria-hidden="true" />,
  },
);

/** Cap how long we wait for an idle slot after `load` before pulling the atlas. */
export const ATLAS_IDLE_TIMEOUT_MS = 1_500;

function LoadingStage() {
  return <div className="atlas-stage atlas-stage--loading" aria-hidden="true" />;
}

export function WordAtlasLazy({
  locale,
  variant = "embed",
  overlay,
}: {
  locale: Locale;
  variant?: "embed" | "hero";
  overlay?: ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId = 0;
    let timeoutId = 0;

    const start = () => {
      if (!cancelled) setReady(true);
    };

    const armIdle = () => {
      if (cancelled) return;
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: ATLAS_IDLE_TIMEOUT_MS });
      } else {
        timeoutId = window.setTimeout(start, 1);
      }
    };

    if (document.readyState === "complete") {
      armIdle();
    } else {
      window.addEventListener("load", armIdle, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", armIdle);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) return <LoadingStage />;
  return <WordAtlasDynamic locale={locale} variant={variant} overlay={overlay} />;
}
