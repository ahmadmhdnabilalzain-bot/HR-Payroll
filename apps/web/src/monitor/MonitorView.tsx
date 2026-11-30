import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { ErrorsPage } from "./ErrorsPage";
import { RulesPage } from "./RulesPage";
import { UptimePage } from "./UptimePage";

/** `#/monitor` (errors), `/uptime` and `/rules`: the IT manager only. */
export function MonitorView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined) return <ErrorsPage />;
  if (a === "uptime") return <UptimePage />;
  if (a === "rules") return <RulesPage />;
  return <Outside missing />;
}
