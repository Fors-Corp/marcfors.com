import type { ReactNode } from "react";
import type { Metadata } from "next";
import { copy } from "@/data/copy";
import { DEFAULT_LOCALE, OG_LOCALES } from "@/lib/locale";
import { CRAWL_ROBOTS } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const { metaTitle: title, metaDescription: description } = copy[DEFAULT_LOCALE];

// Static, request-independent defaults. Per-locale canonical/hreflang/OpenGraph
// live in `app/[locale]/layout.tsx`. Nothing here reads a per-request value —
// doing so would opt the whole route tree into dynamic rendering.
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  keywords: [
    "Marc Fors",
    "CEO",
    "CTO",
    "Fors Corp",
    "Artificial Intelligence engineer",
    "Software engineer",
    "AI software engineer",
    "LLM engineer",
    "LLM agents",
    "Claude Code",
    "MCP",
    "React",
    "TypeScript",
    "Go",
    "Barcelona",
    "software engineer Barcelona",
    "AI engineer Barcelona",
    "ingeniero de software Barcelona",
    "enginyer de software Barcelona",
  ],
  robots: CRAWL_ROBOTS,
  // Webmaster ownership tokens. Set in Vercel; undefined simply omits the tag.
  // Bing's token is the `msvalidate.01` meta name.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_VERIFICATION,
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
  openGraph: {
    title,
    description,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: OG_LOCALES[DEFAULT_LOCALE],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

// The `<html>` / `<body>` shell lives in `app/[locale]/layout.tsx` so the `lang`
// attribute can follow the URL locale without reading a per-request value here.
// Routes outside `[locale]` (`not-found`, `global-error`) render their own shell.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
