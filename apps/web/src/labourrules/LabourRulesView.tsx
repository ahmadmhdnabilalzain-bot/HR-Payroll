import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { ExitPage } from "./ExitPage";
import { HirePage } from "./HirePage";
import { NoticePage } from "./NoticePage";
import { RefPage } from "./RefPage";

/** `#/labourrules` and its four pages (the first is the hire page). */
export function LabourRulesView(p: ViewProps) {
  const [a, extra] = p.rest;
  if (extra !== undefined) return <Outside missing />;
  if (a === undefined || a === "hire") return <HirePage />;
  if (a === "exit") return <ExitPage />;
  if (a === "notice") return <NoticePage />;
  if (a === "reference") return <RefPage />;
  return <Outside missing />;
}
