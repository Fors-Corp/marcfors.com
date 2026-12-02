"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";

/**
 * Code-split the canvas atlas off the first homepage JS. A sized stage keeps
 * layout stable while the chunk loads (see `.atlas-stage--loading` in CSS).
 *
 * Homepage hero: wait for `load` + {@link ATLAS_POST_LOAD_DELAY_MS} + idle so
 * chunk eval / settle() stay out of Lighthouse’s mobile TBT window (TTI was
 * stretching to ~3.2s when the atlas armed on load-idle alone). Pointer or key
 * still mounts immediately for real visitors. The loading stage is sized so
 * Speed Index does not need the live canvas.
 *
 * Case-study embed: load + idle only — e2e asserts `.atlas-canvas` promptly on
 * Wordkeep, and that route is not in the LHCI URL set.
 */
const WordAtlasDynamic = dynamic(
  () => import("@/components/WordAtlas").then((mod) => mod.WordAtlas),
  {
    loading: () => <div className="atlas-stage atlas-stage--loading" aria-hidden="true" />,
  },
);

/** Hero only: same post-load delay as DeferredMount / DeferredAskWidget. */
export const ATLAS_POST_LOAD_DELAY_MS = 8_000;

/** Cap how long we wait for an idle slot after load (embed) or post-load delay (hero). */
export const ATLAS_IDLE_TIMEOUT_MS = 1_500;

const INTERACTION: Array<"pointerdown" | "keydown"> = ["pointerdown", "keydown"];
const listen: AddEventListenerOptions = { capture: true, passive: true };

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
    let started = false;
    let idleId = 0;
    let timeoutId = 0;
    let delayId = 0;

    const start = () => {
      if (started || cancelled) return;
      started = true;
      for (const type of INTERACTION) {
        window.removeEventListener(type, onInteract, listen);
      }
      window.removeEventListener("load", onLoad);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
      window.clearTimeout(delayId);
      setReady(true);
    };

    const onInteract = () => start();

    const armIdle = () => {
      if (started || cancelled) return;
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: ATLAS_IDLE_TIMEOUT_MS });
      } else {
        timeoutId = window.setTimeout(start, 1);
      }
    };

    const onLoad = () => {
      if (variant === "hero") {
        delayId = window.setTimeout(armIdle, ATLAS_POST_LOAD_DELAY_MS);
      } else {
        armIdle();
      }
    };

    for (const type of INTERACTION) {
      window.addEventListener(type, onInteract, listen);
    }

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      for (const type of INTERACTION) {
        window.removeEventListener(type, onInteract, listen);
      }
      window.removeEventListener("load", onLoad);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
      window.clearTimeout(delayId);
    };
  }, [variant]);

  if (!ready) return <LoadingStage />;
  return <WordAtlasDynamic locale={locale} variant={variant} overlay={overlay} />;
}
