"use client";

import { useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { SignalStrings } from "@/components/SignalBoard";
import type { ThemeNames } from "@/components/ThemeSwitcher";
import { DESK_DEFER } from "@/components/deskDefer";
import { subscribeDeferReady } from "@/components/deferUntilReady";
import type { ActivityStrings } from "@/data/copy/types";
import type { AuditSnapshot } from "@/lib/audit";
import type { AtlasPoint } from "@/lib/atlasLayout";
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
  atlasLayout,
}: {
  locale: Locale;
  themeLabel: string;
  themeNames: ThemeNames;
  activity: ActivityStrings;
  signal: SignalStrings;
  audit: AuditSnapshot;
  contributionsFallback: number;
  /** Build-time settled atlas positions (the server snapshot uses the same). */
  atlasLayout?: readonly AtlasPoint[];
}) {
  useEffect(() => {
    let cancelled = false;
    const roots: Root[] = [];
    let atlasIdle = 0;
    let atlasTimer = 0;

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
        // The canvas itself, not WordAtlasLazy: the server snapshot already
        // holds the spot, and this gate has already waited for load + idle.
        import("@/components/WordAtlas"),
        import("@/components/DeskEffects"),
        import("@/components/GitHubActivity"),
        import("@/components/SignalBoard"),
        import("@/components/ContributionCount"),
      ]).then(([themeMod, atlasMod, effectsMod, githubMod, signalMod, countMod]) => {
        if (cancelled) return;
        const ThemeSwitcher = themeMod.ThemeSwitcher;
        const WordAtlas = atlasMod.WordAtlas;
        const DeskEffects = effectsMod.DeskEffects;
        const GitHubActivity = githubMod.GitHubActivity;
        const SignalBoard = signalMod.SignalBoard;
        const ContributionCount = countMod.ContributionCount;

        mountAt(DESK_DEFER.theme, <ThemeSwitcher label={themeLabel} names={themeNames} />);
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
        // The hero already shows the server snapshot, so the canvas can take
        // its own idle slot instead of lengthening the task that mounts the
        // other islands (mobile TBT).
        const mountAtlas = () => {
          if (cancelled) return;
          mountAt(DESK_DEFER.atlas, <WordAtlas locale={locale} variant="hero" layout={atlasLayout} />);
        };
        if (typeof window.requestIdleCallback === "function") {
          atlasIdle = window.requestIdleCallback(mountAtlas, { timeout: 1_000 });
        } else {
          atlasTimer = window.setTimeout(mountAtlas, 0);
        }
      });
    };

    const unsub = subscribeDeferReady(mount);
    return () => {
      cancelled = true;
      unsub();
      if (atlasIdle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(atlasIdle);
      window.clearTimeout(atlasTimer);
      for (const root of roots) root.unmount();
    };
  }, [locale, themeLabel, themeNames, activity, signal, audit, contributionsFallback, atlasLayout]);

  return null;
}
