"use client";

import { useEffect, useState } from "react";
import { SignalRail } from "@/components/SignalRail";
import {
  DEFER_IDLE_TIMEOUT_MS,
  DEFER_POST_LOAD_DELAY_MS,
} from "@/components/DeferredMount";
import { createSpotlightMove } from "@/lib/spotlight";

const INTERACTION: Array<"pointerdown" | "keydown"> = ["pointerdown", "keydown"];
const listen: AddEventListenerOptions = { capture: true, passive: true };

/**
 * Progressive enhancement for the desk: after the same post-load delay as
 * DeferredMount (or on first pointer/key), wire spotlight CSS vars and mount
 * {@link SignalRail}. Until then the rail is an inert shell.
 */
export function DeskEffects() {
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
        idleId = window.requestIdleCallback(start, { timeout: DEFER_IDLE_TIMEOUT_MS });
      } else {
        timeoutId = window.setTimeout(start, 1);
      }
    };

    const onLoad = () => {
      delayId = window.setTimeout(armIdle, DEFER_POST_LOAD_DELAY_MS);
    };

    for (const type of INTERACTION) {
      window.addEventListener(type, onInteract, listen);
    }

    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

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
  }, []);

  useEffect(() => {
    if (!ready) return;
    const desk = document.querySelector<HTMLElement>(".desk");
    if (!desk) return;
    const onMove = createSpotlightMove();
    const handler = (event: PointerEvent) => {
      onMove({
        currentTarget: desk,
        clientX: event.clientX,
        clientY: event.clientY,
      });
    };
    desk.addEventListener("pointermove", handler);
    return () => desk.removeEventListener("pointermove", handler);
  }, [ready]);

  if (!ready) return <div className="signal-rail" aria-hidden="true" />;
  return <SignalRail />;
}
