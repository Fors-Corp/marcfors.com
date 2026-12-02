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
 * hero atlas, desk effects, GitHub activity, signal board, and the live
 * contribution count into their server-rendered placeholder nodes — so the
 * first client graph is not five DeferredMount roots (mobile TBT on `/` / `/ca`).
 */
export function DeskBootstrap({
  locale,
  themeLabel,
  themeNames,
  activity,
  signal,
  audit,
  contributionsFallback,
}: {
  locale: Locale;
  themeLabel: string;
  themeNames: ThemeNames;
  activity: ActivityStrings;
  signal: SignalStrings;
  audit: AuditSnapshot;
  contributionsFallback: number;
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
        import("@/components/ContributionCount"),
      ]).then(([themeMod, atlasMod, effectsMod, githubMod, signalMod, countMod]) => {
        if (cancelled) return;
        const ThemeSwitcher = themeMod.ThemeSwitcher;
        const WordAtlasLazy = atlasMod.WordAtlasLazy;
        const DeskEffects = effectsMod.DeskEffects;
        const GitHubActivity = githubMod.GitHubActivity;
        const SignalBoard = signalMod.SignalBoard;
        const ContributionCount = countMod.ContributionCount;

        mountAt(DESK_DEFER.theme, <ThemeSwitcher label={themeLabel} names={themeNames} />);
        mountAt(DESK_DEFER.atlas, <WordAtlasLazy locale={locale} variant="hero" />);
        mountAt(DESK_DEFER.effects, <DeskEffects />);
        mountAt(DESK_DEFER.github, <GitHubActivity locale={locale} strings={activity} />);
        mountAt(DESK_DEFER.signal, (
          <SignalBoard audit={audit} strings={signal} showHeading={false} />
        ));
        // createRoot replaces the placeholder’s children; render the count text
        // node directly so we do not nest a second .contribution-count span.
        mountAt(
          DESK_DEFER.contributions,
          <ContributionCount locale={locale} fallback={contributionsFallback} />,
        );
      });
    };

    const unsub = subscribeDeferReady(mount);
    return () => {
      cancelled = true;
      unsub();
      for (const root of roots) root.unmount();
    };
  }, [locale, themeLabel, themeNames, activity, signal, audit, contributionsFallback]);

  return null;
}
