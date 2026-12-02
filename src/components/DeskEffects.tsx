"use client";

import { useEffect } from "react";
import { SignalRail } from "@/components/SignalRail";
import { createSpotlightMove } from "@/lib/spotlight";

/**
 * Spotlight CSS vars + {@link SignalRail}. Mounted only after
 * {@link DeferredMount} (or pointer/key) so this island is not on the first
 * homepage client graph during the mobile TBT window.
 */
export function DeskEffects() {
  useEffect(() => {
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
  }, []);

  return <SignalRail />;
}
