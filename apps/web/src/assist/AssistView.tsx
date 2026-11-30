import type { ViewProps } from "../kernel/ui";
import { Assistant } from "./Assistant";
import { Rules } from "./Rules";
import { Scan } from "./receipt/Scan";

/**
 * `#/assist/<page>`: the Assistant (`ask`, with an optional question in
 * the next part), its rules (`rules`) and the receipt scanner (`scan`).
 * Who may open each page is the nav registry's guard (nav/areas/assist).
 */
export function AssistView(p: ViewProps) {
  switch (p.rest[0]) {
    case "rules": return <Rules />;
    case "scan": return <Scan />;
    default: return <Assistant question={p.rest[1] ?? ""} />;
  }
}
