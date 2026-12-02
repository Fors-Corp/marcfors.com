import type { ReactNode } from "react";
import { DESK_DEFER } from "@/components/deskDefer";

/**
 * Server-rendered atlas desk chrome. Spotlight tracking and the progress rail
 * mount later via {@link DeskBootstrap} into {@link DESK_DEFER.effects}.
 */
export function DeskShell({ children }: { children: ReactNode }) {
  return (
    <div className="desk">
      <div className="grid" aria-hidden="true" />
      <div className="spot" aria-hidden="true" />
      <div className="desk-wash" aria-hidden="true" />
      <div id={DESK_DEFER.effects} className="signal-rail" aria-hidden="true" />
      {children}
    </div>
  );
}
