/**
 * Map the visual viewport onto CSS insets for the floating Ask fab.
 * On iOS Safari the software keyboard shrinks visualViewport.height and leaves
 * fixed bottom UI under the keys; lift by `bottom` and cap height to `height`.
 */
export function askFabViewportInsets(
  viewport: Pick<VisualViewport, "height" | "offsetTop">,
  layoutHeight: number,
): { bottom: number; height: number } {
  const height = Math.max(0, viewport.height);
  const bottom = Math.max(0, layoutHeight - viewport.height - viewport.offsetTop);
  return { bottom, height };
}

/**
 * Phones, upright or sideways, where the open chat covers the whole screen.
 * ask-widget.css repeats this query; askWidgetLayout.test.ts keeps them equal.
 */
export const ASK_FULLSCREEN_QUERY = "(max-width: 640px), (max-height: 500px) and (max-width: 1024px)";
