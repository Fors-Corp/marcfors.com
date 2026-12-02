"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";

/**
 * Code-split the canvas atlas off the first JS for the page that mounts it.
 * A sized stage keeps layout stable while the chunk loads.
 *
 * Homepage hero wraps this in {@link DeferredMount} so the chunk stays out of
 * the mobile TBT window; embed (Wordkeep) mounts after load + idle only.
 * Pointer/key still mounts immediately when this island is already in the tree.
 */
const WordAtlasDynamic = dynamic(
  () => import("@/components/WordAtlas").then((mod) => mod.WordAtlas),
  {
    loading: () => <div className="atlas-stage atlas-stage--loading" aria-hidden="true" />,
  },
);

/** Cap how long we wait for an idle slot after `load` before pulling the atlas. */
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

    const start = () => {
      if (started || cancelled) return;
      started = true;
      for (const type of INTERACTION) {
        window.removeEventListener(type, onInteract, listen);
      }
      window.removeEventListener("load", onLoad);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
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

    const onLoad = () => armIdle();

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
    };
  }, []);

  if (!ready) return <LoadingStage />;
  return <WordAtlasDynamic locale={locale} variant={variant} overlay={overlay} />;
}
