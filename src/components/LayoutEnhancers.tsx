"use client";

import "./ask-launcher.css";
import { useEffect, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { AskChatWidgetStrings } from "@/components/AskChatWidget";
import { isDeferReady, subscribeDeferReady } from "@/components/deferUntilReady";
import { withLocale, type Locale } from "@/lib/locale";

type AskProps = { strings: AskChatWidgetStrings; locale?: Locale; openOnMount?: boolean };

/**
 * Thin layout bootstrap: keep FontEnhancer + Ask off every page’s first client
 * graph (including case studies that share the locale layout). Uses the same
 * shared defer gate as DeferredMount so homepage islands and layout extras do
 * not each pay for their own load/idle listeners.
 *
 * Until the Ask chunk mounts, a static launcher holds its corner from the first
 * paint. Before hydration it is a plain link to the full /ask page; after, a
 * click pulls the widget in straight away and opens it.
 */
export function LayoutEnhancers({
  strings,
  locale = "en",
}: {
  strings: AskChatWidgetStrings;
  locale?: Locale;
}) {
  const [extras, setExtras] = useState<ReactNode>(null);
  const mountRef = useRef<(openOnMount: boolean) => void>(() => {});
  const pathname = usePathname();
  const onAskPage = pathname?.endsWith("/ask") ?? false;

  useEffect(() => {
    let cancelled = false;
    let started = false;
    let openOnMount = false;

    const mount = (open: boolean) => {
      openOnMount = openOnMount || open;
      if (cancelled || started) return;
      started = true;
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
            <AskChatWidget strings={strings} locale={locale} openOnMount={openOnMount} />
          </>,
        );
      });
    };
    mountRef.current = mount;

    if (isDeferReady()) {
      mount(false);
      return () => {
        cancelled = true;
      };
    }

    const unsub = subscribeDeferReady(() => {
      if (!cancelled) mount(false);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [strings, locale]);

  if (extras) return extras;
  if (onAskPage) return null;

  const onLauncher = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return; // let modified clicks open /ask in a new tab
    }
    event.preventDefault();
    mountRef.current(true);
  };

  // A labelled landmark so the launcher is not stray content outside every
  // region (axe `region`); the mounted widget's dialog plays that part later.
  return (
    <aside className="ask-fab" aria-label={strings.launcher}>
      <a className="ask-fab-launcher" href={withLocale(locale, "/ask")} onClick={onLauncher}>
        {strings.open}
      </a>
    </aside>
  );
}
