import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { LogPage } from "./LogPage";
import { RunPage } from "./RunPage";
import { SetupPage } from "./SetupPage";

/** `#/directory-sync/setup` (also the bare section), `/run`, `/log`. */
export function DirView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined || a === "setup") return <SetupPage />;
  if (a === "run") return <RunPage />;
  if (a === "log") return <LogPage />;
  return <Outside missing />;
}
