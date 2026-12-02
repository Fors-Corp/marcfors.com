"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/errors";
import { fallbackSurface } from "@/lib/fallbackSurface";

/**
 * Last-resort boundary: catches errors thrown by the root layout itself, where
 * `app/error.tsx` cannot help. It must render its own `<html>` / `<body>` because
 * it replaces the root layout, and it cannot rely on `globals.css` being applied,
 * so the styling here is inline and self-contained.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("global-error", { message: error.message, digest: error.digest });
    reportClientError(error, "global-error");
  }, [error]);

  return (
    <html lang="en">
      <body style={fallbackSurface.body}>
        <p style={fallbackSurface.label}>
          Marc Fors
        </p>
        <h1 style={fallbackSurface.heading}>Something went dark.</h1>
        <p style={{ ...fallbackSurface.lede, maxWidth: "36ch" }}>
          The atlas hit an unexpected error. Reloading usually clears it.
        </p>
        <button
          type="button"
          onClick={reset}
          style={fallbackSurface.action}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
