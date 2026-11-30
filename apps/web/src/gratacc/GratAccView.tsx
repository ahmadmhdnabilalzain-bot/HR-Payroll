import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { GratuityReport } from "./Report";

/** `#/gratacc`: the gratuity liability report (one page). */
export function GratAccView(p: ViewProps) {
  if (p.rest.length > 0) return <Outside missing />;
  return <GratuityReport />;
}
