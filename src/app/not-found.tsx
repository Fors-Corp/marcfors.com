import Link from "next/link";
import { fallbackSurface } from "@/lib/fallbackSurface";
import { SITE_NAME } from "@/lib/site";

/**
 * Single 404 for the whole site. It renders its own `<html>` / `<body>` because
 * the root layout is a bare pass-through.
 *
 * It is intentionally static and English-only: reading a per-request value here
 * opts the entire route tree back into on-demand rendering, which would undo the
 * static generation of every localized page. Nested `not-found` boundaries inside
 * `[locale]` are not reliably reached by `notFound()` from descendant pages, so
 * this is the one 404 surface.
 */
export default function NotFound() {
  return (
    <html lang="en">
      <head>
        <meta name="robots" content="noindex" />
        <title>{`Page not found — ${SITE_NAME}`}</title>
      </head>
      <body style={fallbackSurface.body}>
        <p style={fallbackSurface.label}>
          {SITE_NAME}
        </p>
        <h1 style={fallbackSurface.heading}>Page not found</h1>
        <p style={{ ...fallbackSurface.lede, maxWidth: "44ch" }}>
          That address is not part of this atlas.
        </p>
        <Link
          href="/"
          style={fallbackSurface.action}
        >
          Go to homepage
        </Link>
      </body>
    </html>
  );
}
