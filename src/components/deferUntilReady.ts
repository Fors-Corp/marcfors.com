/**
 * Shared post-load + idle (or pointer/key) gate for DeferredMount and
 * LayoutEnhancers. One arming pass for the whole page — N islands must not
 * each attach their own load/idle/interaction listeners (mobile TBT).
 */

export const DEFER_POST_LOAD_DELAY_MS = 8_000;
export const DEFER_IDLE_TIMEOUT_MS = 1_500;

const INTERACTION: Array<"pointerdown" | "keydown"> = ["pointerdown", "keydown"];
const listen: AddEventListenerOptions = { capture: true, passive: true };

type Listener = () => void;

let ready = false;
let armed = false;
let idleId = 0;
let timeoutId = 0;
let delayId = 0;
const listeners = new Set<Listener>();

function notify() {
  ready = true;
  for (const listener of [...listeners]) listener();
  listeners.clear();
}

function disarm() {
  for (const type of INTERACTION) {
    window.removeEventListener(type, onInteract, listen);
  }
  window.removeEventListener("load", onLoad);
  if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
  window.clearTimeout(timeoutId);
  window.clearTimeout(delayId);
  idleId = 0;
  timeoutId = 0;
  delayId = 0;
}

function start() {
  if (ready) return;
  disarm();
  notify();
}

function onInteract() {
  start();
}

function armIdle() {
  if (ready) return;
  if (typeof window.requestIdleCallback === "function") {
    idleId = window.requestIdleCallback(start, { timeout: DEFER_IDLE_TIMEOUT_MS });
  } else {
    timeoutId = window.setTimeout(start, 0);
  }
}

function onLoad() {
  delayId = window.setTimeout(armIdle, DEFER_POST_LOAD_DELAY_MS);
}

function arm() {
  if (ready || armed || typeof window === "undefined") return;
  armed = true;
  for (const type of INTERACTION) {
    window.addEventListener(type, onInteract, listen);
  }
  if (document.readyState === "complete") onLoad();
  else window.addEventListener("load", onLoad, { once: true });
}

/** True once the shared defer gate has fired (module lifetime). */
export function isDeferReady(): boolean {
  return ready;
}

/**
 * Subscribe to the shared gate. Returns an unsubscribe. If already ready,
 * calls `listener` synchronously and returns a no-op unsubscribe.
 */
export function subscribeDeferReady(listener: Listener): () => void {
  if (ready) {
    listener();
    return () => {};
  }
  arm();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test-only: reset module state between Vitest cases. */
export function resetDeferUntilReadyForTests(): void {
  if (typeof window !== "undefined") disarm();
  ready = false;
  armed = false;
  listeners.clear();
}
