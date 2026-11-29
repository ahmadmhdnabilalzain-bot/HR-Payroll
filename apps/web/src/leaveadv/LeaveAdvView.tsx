import { Suspense } from "react";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { AdvForm } from "./Form";
import { AdvList } from "./List";
import { AdvRecord } from "./RecordPage";

/** `#/leaveadv`, `#/leaveadv/new` and `#/leaveadv/<id>`. The form
 * reads the pay record (the limit is a share of the person's basic),
 * which loads as its own chunk. */
export function LeaveAdvView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined) return <AdvList />;
  if (a === "new") {
    return <Suspense fallback={null}><AdvForm /></Suspense>;
  }
  return <AdvRecord id={a} />;
}
