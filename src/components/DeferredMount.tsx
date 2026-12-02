"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  DEFER_IDLE_TIMEOUT_MS,
  DEFER_POST_LOAD_DELAY_MS,
  isDeferReady,
  subscribeDeferReady,
} from "@/components/deferUntilReady";

export { DEFER_IDLE_TIMEOUT_MS, DEFER_POST_LOAD_DELAY_MS };

/**
 * Renders `fallback` until the shared defer gate fires (`load` +
 * {@link DEFER_POST_LOAD_DELAY_MS} + idle, or pointer/key), then mounts
 * `children`. Multiple islands share one arming pass via
 * {@link subscribeDeferReady}.
 */
export function DeferredMount({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [ready, setReady] = useState(isDeferReady);

  useEffect(() => subscribeDeferReady(() => setReady(true)), []);

  if (!ready) return fallback;
  return children;
}
