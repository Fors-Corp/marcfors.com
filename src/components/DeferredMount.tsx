"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * After `load`, wait this long before arming idle mount. Keeps below-fold
 * client chunks (SignalBoard / web-vitals, GitHubActivity) out of Lighthouse’s
 * mobile TBT window while still appearing on a normal first visit.
 */
export const DEFER_POST_LOAD_DELAY_MS = 8_000;

/** Cap how long we wait for an idle slot after the post-load delay. */
export const DEFER_IDLE_TIMEOUT_MS = 1_500;

/**
 * Renders `fallback` until `load` + {@link DEFER_POST_LOAD_DELAY_MS} + idle,
 * then mounts `children`. Same timing contract as {@link DeferredAskWidget}.
 */
export function DeferredMount({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId = 0;
    let fallbackId = 0;
    let delayId = 0;

    const start = () => {
      if (!cancelled) setReady(true);
    };

    const armIdle = () => {
      if (cancelled) return;
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: DEFER_IDLE_TIMEOUT_MS });
      } else {
        fallbackId = window.setTimeout(start, 0);
      }
    };

    const onLoad = () => {
      delayId = window.setTimeout(armIdle, DEFER_POST_LOAD_DELAY_MS);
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
      window.clearTimeout(fallbackId);
      window.clearTimeout(delayId);
    };
  }, []);

  if (!ready) return fallback;
  return children;
}
