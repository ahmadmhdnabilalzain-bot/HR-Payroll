import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { SwitchedGate } from "../switched/Gate";
import { LogPage } from "./LogPage";
import { RunPage } from "./RunPage";
import { SetupPage } from "./SetupPage";

/**
 * `#/directory-sync/setup` (also the bare section), `/run`, `/log`. The
 * Setup page holds the switch, so it opens while the switch is off; the
 * run and the log show "not on for your company" until it is on.
 */
export function DirView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined || a === "setup") return <SetupPage />;
  if (a === "run") return <SwitchedGate feature="directory-sync">
    <RunPage /></SwitchedGate>;
  if (a === "log") return <SwitchedGate feature="directory-sync">
    <LogPage /></SwitchedGate>;
  return <Outside missing />;
}
