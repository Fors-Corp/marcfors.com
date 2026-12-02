"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import type { AskChatWidgetStrings } from "@/components/AskChatWidget";
import { isDeferReady, subscribeDeferReady } from "@/components/deferUntilReady";
import type { Locale } from "@/lib/locale";

type AskProps = { strings: AskChatWidgetStrings; locale?: Locale };

/**
 * Thin layout bootstrap: keep FontEnhancer + Ask off every page’s first client
 * graph (including case studies that share the locale layout). Uses the same
 * shared defer gate as DeferredMount so homepage islands and layout extras do
 * not each pay for their own load/idle listeners.
 */
export function LayoutEnhancers({
  strings,
  locale = "en",
}: {
  strings: AskChatWidgetStrings;
  locale?: Locale;
}) {
  const [extras, setExtras] = useState<ReactNode>(null);

  useEffect(() => {
    let cancelled = false;

    const mount = () => {
      if (cancelled) return;
      void Promise.all([
        import("@/components/FontEnhancer"),
        import("@/components/AskChatWidget"),
      ]).then(([fontMod, askMod]) => {
        if (cancelled) return;
        const FontEnhancer = fontMod.FontEnhancer;
        const AskChatWidget = askMod.AskChatWidget as ComponentType<AskProps>;
        setExtras(
          <>
            <FontEnhancer />
            <AskChatWidget strings={strings} locale={locale} />
          </>,
        );
      });
    };

    if (isDeferReady()) {
      mount();
      return () => {
        cancelled = true;
      };
    }

    const unsub = subscribeDeferReady(() => {
      if (!cancelled) mount();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [strings, locale]);

  return extras;
}
