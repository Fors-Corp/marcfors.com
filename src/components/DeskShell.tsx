import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { DeferredMount } from "@/components/DeferredMount";

const DeskEffects = dynamic(
  () => import("@/components/DeskEffects").then((mod) => mod.DeskEffects),
  {
    loading: () => <div className="signal-rail" aria-hidden="true" />,
  },
);

/**
 * Server-rendered atlas desk chrome. Spotlight tracking and the progress rail
 * attach later via {@link DeskEffects} behind {@link DeferredMount} so they are
 * not an early client boundary wrapping the whole homepage.
 */
export function DeskShell({ children }: { children: ReactNode }) {
  return (
    <div className="desk">
      <div className="grid" aria-hidden="true" />
      <div className="spot" aria-hidden="true" />
      <div className="desk-wash" aria-hidden="true" />
      <DeferredMount fallback={<div className="signal-rail" aria-hidden="true" />}>
        <DeskEffects />
      </DeferredMount>
      {children}
    </div>
  );
}
