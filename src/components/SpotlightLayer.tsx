import type { ReactNode } from "react";
import { DeskShell } from "@/components/DeskShell";

/**
 * @deprecated Prefer {@link DeskShell}. Kept as a thin alias so older docs and
 * imports that name the spotlight shell still resolve.
 */
export function SpotlightLayer({ children }: { children: ReactNode }) {
  return <DeskShell>{children}</DeskShell>;
}
