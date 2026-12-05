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

  it("keeps Ask and FontEnhancer off every locale route’s first client graph", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    const enhancers = read("components/LayoutEnhancers.tsx");
    const defer = read("components/deferUntilReady.ts");
    const desk = read("components/Desk.tsx");
    // Thin bootstrap only — FontEnhancer + AskChatWidget load after the shared gate.
    expect(localeLayout).toContain("LayoutEnhancers");
    expect(localeLayout).not.toContain("DeferredAskWidget");
    expect(localeLayout).not.toContain("<FontEnhancer");
    expect(enhancers).toContain('import("@/components/FontEnhancer")');
    expect(enhancers).toContain('import("@/components/AskChatWidget")');
    expect(enhancers).toContain("subscribeDeferReady");
    expect(defer).toContain("DEFER_POST_LOAD_DELAY_MS");
    expect(defer).toContain("pointerdown");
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

  it("defers the Wordkeep atlas until after load idle; homepage uses DeskBootstrap", () => {
    const lazy = read("components/WordAtlasLazy.tsx");
    const desk = read("components/Desk.tsx");
    const boot = read("components/DeskBootstrap.tsx");
    // Embed (Wordkeep e2e) arms on load + idle. Homepage hero mounts via
    // DeskBootstrap after the shared defer gate.
    expect(lazy).not.toMatch(/ATLAS_POST_LOAD_DELAY_MS/);
    expect(lazy).toMatch(/ATLAS_IDLE_TIMEOUT_MS\s*=\s*1_500/);
    expect(lazy).toContain('window.addEventListener("load"');
    expect(lazy).toContain("pointerdown");
    expect(desk).toContain("DESK_DEFER.atlas");
    // Hero: server snapshot in the placeholder, canvas straight after the gate.
    expect(boot).toContain('import("@/components/WordAtlas")');
    expect(desk).toMatch(/<AtlasSnapshot locale=\{locale\} variant="hero" layout=\{atlasLayout\} \/>/);
    expect(boot).toMatch(/<WordAtlas locale=\{locale\} variant="hero" layout=\{atlasLayout\} \/>/);
  });

  it("paints the Wordkeep atlas from the server before its canvas chunk loads", () => {
    const page = read("app/[locale]/work/[slug]/page.tsx");
    const lazy = read("components/WordAtlasLazy.tsx");
    // Layout settles at build time; the snapshot is the placeholder and the
    // canvas gets the same positions, so nothing re-settles on the client.
    expect(page).toContain("settledAtlasLayout()");
    expect(page).toMatch(/placeholder=\{<AtlasSnapshot /);
    expect(page).toMatch(/layout=\{atlasLayout\}/);
    // `next/dynamic`'s loading slot would blank the snapshot while the chunk downloads.
    expect(lazy).not.toContain('from "next/dynamic"');
    expect(lazy).toContain('import("@/components/WordAtlas")');
  });

  it("keeps the signal board off the first homepage JS", () => {
    const desk = read("components/Desk.tsx");
    const boot = read("components/DeskBootstrap.tsx");
    expect(desk).toContain('import type { SignalStrings } from "@/components/SignalBoard"');
    expect(desk).not.toContain('from "@/components/SignalBoard"\n');
    expect(desk).not.toMatch(/import \{[^}]*\bSignalBoard\b/);
    expect(desk).toContain("<DeskBootstrap");
    expect(desk).not.toContain("DeferredMount");
    expect(boot).toContain('import("@/components/SignalBoard")');
    expect(boot).toContain('import("@/components/GitHubActivity")');
    expect(boot).toContain('import("@/components/ContributionCount")');
    expect(desk).toContain("contributionsFallback");
  });

  it("keeps theme switcher and hero atlas off the first homepage client graph", () => {
    const desk = read("components/Desk.tsx");
    const boot = read("components/DeskBootstrap.tsx");
    const gate = read("components/deferUntilReady.ts");
    expect(desk).not.toMatch(/import \{[^}]*\bThemeSwitcher\b/);
    expect(desk).not.toContain('from "@/components/WordAtlasLazy"');
    expect(desk).toContain("ThemeSwitcherFallback");
    expect(desk).toContain("DESK_DEFER.theme");
    expect(boot).toContain('import("@/components/ThemeSwitcher")');
    expect(boot).toContain("subscribeDeferReady");
    // Pointer/key must still mount deferred islands for real visitors.
    expect(gate).toContain("pointerdown");
  });

  it("keeps the language panel a direct child of details for open-state CSS", () => {
    const switcher = read("components/LanguageSwitcher.tsx");
    const persist = read("components/LocalePersist.tsx");
    // Summary stays server-rendered; LocalePersist *is* the .chrome-menu-panel
    // so `.chrome-menu[open] > .chrome-menu-panel` works (client onClick persist).
    expect(switcher).not.toContain("DeferredMount");
    expect(switcher).toContain("<LocalePersist langLabel={langLabel}>");
    expect(persist).toMatch(/^["']use client["']/m);
    expect(persist).toContain('className="chrome-menu-panel langs"');
    expect(persist).toContain("writeLocale");
  });

  it("does not preload hero fonts; body starts on system stacks", () => {
    const localeLayout = read("app/[locale]/layout.tsx");
    expect(localeLayout).toMatch(/Spectral\(\{[\s\S]*?preload: false/);
    expect(localeLayout).toMatch(/Manrope\(\{[\s\S]*?preload: false/);
    // FontEnhancer + Ask mount only after LayoutEnhancers bootstraps (idle /
    // interaction / 8s) so they stay off the first client graph.
    expect(localeLayout).toContain("<LayoutEnhancers");
    expect(localeLayout).not.toContain("<FontEnhancer");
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

  it("pins compact chrome menus to the header on a phone", () => {
    const css = read("app/globals.css");
    const start = css.indexOf("@media (max-width: 720px)");
    const end = css.indexOf("@media", start + 10);
    const phone = css.slice(start, end);
    expect(phone.startsWith("@media (max-width: 720px)")).toBe(true);
    expect(phone).toMatch(/\.chrome-menu \{ position: static; \}/);
    expect(phone).toContain(".langs-menu .chrome-menu-panel");
    expect(phone).toContain(
      "max-height: calc(100dvh - 100% - 3rem - env(safe-area-inset-bottom, 0px))",
    );
    expect(phone).toContain("overflow-y: auto");
  });

  it("ships a global-error boundary with its own html/body", () => {
    const globalError = read("app/global-error.tsx");
    expect(globalError).toMatch(/["'`]use client["'`]/);
    expect(globalError).toMatch(/<html/);
    expect(globalError).toMatch(/<body/);
    expect(globalError).toContain("reset");
  });
});
