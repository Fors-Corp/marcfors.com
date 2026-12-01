"use client";

import { useEffect } from "react";
import { DEFER_POST_LOAD_DELAY_MS, DEFER_IDLE_TIMEOUT_MS } from "@/components/DeferredMount";

/**
 * First paint (and Lantern’s simulated LCP) uses system stacks set on `<body>`
 * in the locale layout. After the same post-load delay as DeferredMount, swap
 * `--serif` / `--mono` to next/font so Spectral/Manrope still land on a normal
 * visit without sitting on the homepage LCP critical path (CI desktop Perf was
 * 0.99 on `/` when webfonts were modeled into simulated LCP).
 */
export function FontEnhancer() {
  useEffect(() => {
    let idleId = 0;
    let timeoutId = 0;
    let delayId = 0;

    const enhance = () => {
      // Set on `:root` (WordAtlas reads `--serif` from documentElement) and body
      // (inline layout styles also live there) so both pick up next/font.
      for (const style of [document.documentElement.style, document.body.style]) {
        style.setProperty(
          "--serif",
          "var(--font-serif-loaded), Spectral, Georgia, \"Iowan Old Style\", Palatino, \"Times New Roman\", serif",
        );
        style.setProperty(
          "--mono",
          "var(--font-mono-loaded), Manrope, system-ui, -apple-system, \"Segoe UI\", sans-serif",
        );
      }
    };

    const armIdle = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(enhance, { timeout: DEFER_IDLE_TIMEOUT_MS });
      } else {
        timeoutId = window.setTimeout(enhance, 1);
      }
    };

    const onLoad = () => {
      delayId = window.setTimeout(armIdle, DEFER_POST_LOAD_DELAY_MS);
    };

    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    return () => {
      window.removeEventListener("load", onLoad);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
      window.clearTimeout(delayId);
    };
  }, []);

  return null;
}
