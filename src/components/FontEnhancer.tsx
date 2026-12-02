"use client";

import { useEffect } from "react";

/**
 * First paint (and Lantern’s simulated LCP) uses system stacks set on `<body>`
 * in the locale layout. {@link LayoutEnhancers} mounts this after the same
 * post-load delay as DeferredMount (or on pointer/key), so apply the next/font
 * swap immediately on mount — no nested idle wait.
 */
export function FontEnhancer() {
  useEffect(() => {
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
  }, []);

  return null;
}
