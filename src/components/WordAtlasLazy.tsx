"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";

/**
 * Code-split the canvas atlas off the first homepage JS. A sized stage keeps
 * layout stable while the chunk loads (see `.atlas-stage--loading` in CSS).
 *
 * Same timing as Ask / DeferredMount: wait for `load`, then a post-load delay,
 * then an idle slot — so settle()+first draw do not stack on React hydration
 * inside the mobile TBT window (CI was seeing Perf 0.86–0.96 on `/` when the
 * atlas armed idle immediately on load with only a 4s timeout).
 */
const WordAtlasDynamic = dynamic(
  () => import("@/components/WordAtlas").then((mod) => mod.WordAtlas),
  {
    loading: () => <div className="atlas-stage atlas-stage--loading" aria-hidden="true" />,
  },
);

/** After `load`, wait this long before arming idle mount. */
export const ATLAS_POST_LOAD_DELAY_MS = 8_000;

/** Cap how long we wait for an idle slot after the post-load delay. */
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
    let delayId = 0;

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

    const onLoad = () => {
      delayId = window.setTimeout(armIdle, ATLAS_POST_LOAD_DELAY_MS);
    };

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
      window.clearTimeout(delayId);
    };
  }, []);

  if (!ready) return <LoadingStage />;
  return <WordAtlasDynamic locale={locale} variant={variant} overlay={overlay} />;
}
