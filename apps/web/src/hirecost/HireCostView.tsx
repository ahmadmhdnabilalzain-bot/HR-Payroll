import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { CostPage } from "./CostPage";
import { EmirPage } from "./EmirPage";
import { ReportPage } from "./ReportPage";
import { ReqCostPage } from "./ReqCostPage";
import { RetentionPage } from "./RetentionPage";

/** `#/hirecost` and its four pages. */
export function HireCostView(p: ViewProps) {
  const [a, key, extra] = p.rest;
  if (a === undefined) return <CostPage />;
  if (a === "report" && key === undefined) return <ReportPage />;
  if (a === "emirati" && key === undefined) return <EmirPage />;
  if (a === "retention" && key === undefined) return <RetentionPage />;
  if (a === "req" && key !== undefined && extra === undefined) {
    return <ReqCostPage reqKey={key} />;
  }
  return <Outside missing />;
}
