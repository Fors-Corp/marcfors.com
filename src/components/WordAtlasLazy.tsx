"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { WordAtlas as WordAtlasComponent } from "@/components/WordAtlas";
import type { AtlasPoint } from "@/lib/atlasLayout";
import type { Locale } from "@/lib/locale";

/**
 * Code-split the canvas atlas off the first JS for the page that mounts it.
 * Until the chunk is in, `placeholder` holds the spot — the Wordkeep page
 * passes the server-rendered {@link AtlasSnapshot}, so the graph is on screen
 * from the first paint; without one, a sized empty stage keeps layout stable.
 *
 * Homepage hero mounts this via DeskBootstrap so the chunk stays out of the
 * mobile TBT window; embed (Wordkeep) mounts after load + idle only.
 * Pointer/key still mounts immediately when this island is already in the tree.
 *
 * The chunk is imported by hand rather than through `next/dynamic` so the
 * placeholder stays up until the module has resolved — `dynamic`'s loading
 * slot would swap the snapshot for an empty stage while the chunk downloads.
 */
type AtlasModule = { WordAtlas: typeof WordAtlasComponent };
const loadAtlas = (): Promise<AtlasModule> => import("@/components/WordAtlas");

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
  layout,
  placeholder,
}: {
  locale: Locale;
  variant?: "embed" | "hero";
  overlay?: ReactNode;
  /** Build-time settled positions, forwarded so the canvas skips its own settle. */
  layout?: readonly AtlasPoint[];
  /** Shown until the canvas chunk has loaded (e.g. the static snapshot). */
  placeholder?: ReactNode;
}) {
  const [Atlas, setAtlas] = useState<AtlasModule["WordAtlas"] | null>(null);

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
      void loadAtlas().then((mod) => {
        if (!cancelled) setAtlas(() => mod.WordAtlas);
      });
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

  if (!Atlas) return placeholder ?? <LoadingStage />;
  return <Atlas locale={locale} variant={variant} overlay={overlay} layout={layout} />;
}
