"use client";

import { useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { SignalStrings } from "@/components/SignalBoard";
import type { ThemeNames } from "@/components/ThemeSwitcher";
import { DESK_DEFER } from "@/components/deskDefer";
import { subscribeDeferReady } from "@/components/deferUntilReady";
import type { ActivityStrings } from "@/data/copy/types";
import type { AuditSnapshot } from "@/lib/audit";
import type { Locale } from "@/lib/locale";

/**
 * Single homepage client island. After the shared defer gate, mounts theme,
 * hero atlas, desk effects, GitHub activity, and the signal board into their
 * server-rendered placeholder nodes — so the first client graph is not five
 * DeferredMount roots (mobile TBT on `/` and `/ca`).
 */
export function DeskBootstrap({
  locale,
  themeLabel,
  themeNames,
  activity,
  signal,
  audit,
}: {
  locale: Locale;
  themeLabel: string;
  themeNames: ThemeNames;
  activity: ActivityStrings;
  signal: SignalStrings;
  audit: AuditSnapshot;
}) {
  useEffect(() => {
    let cancelled = false;
    const roots: Root[] = [];

    const mountAt = (id: string, node: ReactNode) => {
      const el = document.getElementById(id);
      if (!el) return;
      const root = createRoot(el);
      root.render(node);
      roots.push(root);
    };

    const mount = () => {
      void Promise.all([
        import("@/components/ThemeSwitcher"),
        import("@/components/WordAtlasLazy"),
        import("@/components/DeskEffects"),
        import("@/components/GitHubActivity"),
        import("@/components/SignalBoard"),
      ]).then(([themeMod, atlasMod, effectsMod, githubMod, signalMod]) => {
        if (cancelled) return;
        const ThemeSwitcher = themeMod.ThemeSwitcher;
        const WordAtlasLazy = atlasMod.WordAtlasLazy;
        const DeskEffects = effectsMod.DeskEffects;
        const GitHubActivity = githubMod.GitHubActivity;
        const SignalBoard = signalMod.SignalBoard;

        mountAt(DESK_DEFER.theme, <ThemeSwitcher label={themeLabel} names={themeNames} />);
        mountAt(DESK_DEFER.atlas, <WordAtlasLazy locale={locale} variant="hero" />);
        mountAt(DESK_DEFER.effects, <DeskEffects />);
        mountAt(DESK_DEFER.github, <GitHubActivity locale={locale} strings={activity} />);
        mountAt(DESK_DEFER.signal, (
          <SignalBoard audit={audit} strings={signal} showHeading={false} />
        ));
      });
    };

    const unsub = subscribeDeferReady(mount);
    return () => {
      cancelled = true;
      unsub();
      for (const root of roots) root.unmount();
    };
  }, [locale, themeLabel, themeNames, activity, signal, audit]);

  return null;
}
