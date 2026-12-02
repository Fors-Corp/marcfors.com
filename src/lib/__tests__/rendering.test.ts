import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = path.resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(path.join(srcRoot, rel), "utf8");

/**
 * These are invariant guards, not behaviour tests: the localized pages are only
 * statically prerendered while nothing in the shared render tree (root layout,
 * root not-found) touches a per-request API. A regression here silently turns the
 * whole site dynamic again — exactly the bug this refactor fixed.
 */
describe("static rendering invariants", () => {
  it("keeps the root layout a request-independent pass-through", () => {
    const layout = read("app/layout.tsx");
    expect(layout).not.toMatch(/\bheaders\s*\(/);
    expect(layout).not.toMatch(/\bcookies\s*\(/);
    expect(layout).not.toMatch(/["'`]use client["'`]/);
    expect(layout).toMatch(/return children/);
  });

  it("keeps the single 404 surface static (no dynamic APIs)", () => {
    const notFound = read("app/not-found.tsx");
    expect(notFound).not.toMatch(/\bheaders\s*\(/);
    expect(notFound).not.toMatch(/\bcookies\s*\(/);
    // It renders its own shell because the root layout no longer provides one.
    expect(notFound).toMatch(/<html/);
    expect(notFound).toMatch(/<body/);
  });

  it("moves the html/body shell and locale into the [locale] layout", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toMatch(/<html lang=\{locale\}/);
    expect(localeLayout).toMatch(/<body/);
    expect(localeLayout).toContain("ANTI_FLASH_SCRIPT");
    expect(localeLayout).toContain("<JsonLd data={siteJsonLd()} />");
    expect(localeLayout).toContain("generateStaticParams");
  });

  it("wires up first-party Vercel Web Analytics from the [locale] layout", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toContain('from "@vercel/analytics/next"');
    expect(localeLayout).toMatch(/<Analytics\s*\/>/);
  });

  it("exports an adaptive theme-color viewport", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toMatch(/export const viewport: Viewport/);
    expect(localeLayout).toContain("(prefers-color-scheme: dark)");
    expect(localeLayout).toContain("(prefers-color-scheme: light)");
  });

  it("keeps Ask off the homepage critical path", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    const defer = read("components/DeferredAskWidget.tsx");
    const desk = read("components/Desk.tsx");
    expect(localeLayout).toContain("DeferredAskWidget");
    expect(defer).toContain("ASK_IDLE_TIMEOUT_MS");
    expect(defer).toMatch(/ASK_IDLE_TIMEOUT_MS\s*=\s*1_500/);
    // Post-load delay keeps the Ask chunk out of Lighthouse’s TBT window;
    // pointer/key still mounts immediately for real visitors.
    expect(defer).toMatch(/ASK_POST_LOAD_DELAY_MS\s*=\s*8_000/);
    expect(desk).toMatch(/withLocale\(locale,\s*"\/ask"\)[^>]{0,80}prefetch=\{false\}/);
  });

  it("gates Vercel Analytics to deployed Vercel runtimes", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toMatch(/process\.env\.VERCEL\s*\?\s*<Analytics/);
  });

  it("inlines CSS on production builds to cut the render-blocking waterfall", () => {
    const config = readFileSync(path.resolve(srcRoot, "../next.config.ts"), "utf8");
    expect(config).toMatch(/experimental:\s*\{[\s\S]*inlineCss:\s*true/);
  });

  it("defers the Wordkeep atlas until after load idle; homepage wraps it in DeferredMount", () => {
    const lazy = read("components/WordAtlasLazy.tsx");
    const desk = read("components/Desk.tsx");
    // Embed (Wordkeep e2e) arms on load + idle. Homepage hero sits behind
    // DeferredMount so the chunk is off the first client graph / TBT window.
    expect(lazy).not.toMatch(/ATLAS_POST_LOAD_DELAY_MS/);
    expect(lazy).toMatch(/ATLAS_IDLE_TIMEOUT_MS\s*=\s*1_500/);
    expect(lazy).toContain('window.addEventListener("load"');
    expect(lazy).toContain("pointerdown");
    expect(desk).toMatch(/<DeferredMount[\s\S]*?<WordAtlasLazy/);
  });

  it("keeps the signal board off the first homepage JS", () => {
    const desk = read("components/Desk.tsx");
    expect(desk).toMatch(/const SignalBoard = dynamic\(/);
    expect(desk).toContain('import type { SignalStrings } from "@/components/SignalBoard"');
    expect(desk).not.toContain('from "@/components/SignalBoard"\n');
    expect(desk).not.toMatch(/import \{[^}]*\bSignalBoard\b/);
    // dynamic() alone still mounts after hydration; DeferredMount keeps the
    // web-vitals / activity chunks out of the mobile TBT window.
    expect(desk).toContain("DeferredMount");
    expect(desk).toMatch(/<DeferredMount[\s\S]*?<SignalBoard/);
    expect(desk).toMatch(/<DeferredMount[\s\S]*?<GitHubActivity/);
  });

  it("keeps theme switcher and hero atlas off the first homepage client graph", () => {
    const desk = read("components/Desk.tsx");
    const defer = read("components/DeferredMount.tsx");
    expect(desk).toMatch(/const ThemeSwitcher = dynamic\(/);
    expect(desk).toMatch(/const WordAtlasLazy = dynamic\(/);
    expect(desk).not.toMatch(/import \{[^}]*\bThemeSwitcher\b/);
    expect(desk).not.toContain('from "@/components/WordAtlasLazy"');
    expect(desk).toMatch(/<DeferredMount[\s\S]*?<ThemeSwitcher/);
    expect(desk).toContain("ThemeSwitcherFallback");
    // Pointer/key must still mount deferred islands for real visitors.
    expect(defer).toContain("pointerdown");
  });

  it("keeps the language panel a direct child of details for open-state CSS", () => {
    const switcher = read("components/LanguageSwitcher.tsx");
    const persist = read("components/LocalePersist.tsx");
    // Summary stays server-rendered (not behind DeferredMount); LocalePersist
    // *is* the .chrome-menu-panel so `.chrome-menu[open] > .chrome-menu-panel` works.
    expect(switcher).not.toContain("DeferredMount");
    expect(switcher).toContain("<LocalePersist langLabel={langLabel}>");
    expect(persist).toContain('className="chrome-menu-panel langs"');
  });

  it("does not preload hero fonts; body starts on system stacks", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toMatch(/Spectral\(\{[\s\S]*?preload: false/);
    expect(localeLayout).toMatch(/Manrope\(\{[\s\S]*?preload: false/);
    expect(localeLayout).toContain("<FontEnhancer");
    expect(localeLayout).toMatch(
      /"--serif":\s*"Georgia, \\"Iowan Old Style\\", Palatino, \\"Times New Roman\\", serif"/,
    );
    expect(localeLayout).toMatch(
      /"--mono":\s*"system-ui, -apple-system, \\"Segoe UI\\", sans-serif"/,
    );
    const css = read("app/globals.css");
    expect(css).toMatch(
      /\.tagline \{[\s\S]*?font-family: Georgia, "Iowan Old Style", Palatino, "Times New Roman", serif/,
    );
  });

  it("ships a global-error boundary with its own html/body", () => {
    const globalError = read("app/global-error.tsx");
    expect(globalError).toMatch(/["'`]use client["'`]/);
    expect(globalError).toMatch(/<html/);
    expect(globalError).toMatch(/<body/);
    expect(globalError).toContain("reset");
  });
});
