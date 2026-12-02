import dynamic from "next/dynamic";
import type { ReactNode } from "react";

const DeskEffects = dynamic(
  () => import("@/components/DeskEffects").then((mod) => mod.DeskEffects),
  {
    loading: () => <div className="signal-rail" aria-hidden="true" />,
  },
);

/**
 * Server-rendered atlas desk chrome. Spotlight tracking and the progress rail
 * attach later via {@link DeskEffects} so they are not an early client boundary
 * wrapping the whole homepage (that parent island was showing up in mobile TBT).
 */
export function DeskShell({ children }: { children: ReactNode }) {
  return (
    <div className="desk">
      <div className="grid" aria-hidden="true" />
      <div className="spot" aria-hidden="true" />
      <div className="desk-wash" aria-hidden="true" />
      <DeskEffects />
      {children}
    </div>
  );
}
