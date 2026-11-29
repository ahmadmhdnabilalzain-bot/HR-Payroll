import type { DemoData } from "../../demo/data/types";
import type { TimeData } from "../../demo/data/time-types";
import type { DemoState } from "../../demo/state";
import { risksOf } from "./busfactor";
import { enabled } from "./ops-modules";
import { ctxOf } from "./source";

/**
 * What the chairman's read-only board and Home may show of the pack:
 * the number of capabilities held by one person or none. Null while the
 * module is off, so no tile is drawn from a hidden module's data.
 */
export function busBoard(d: DemoData, s: DemoState, t: TimeData | null)
  : { single: number; total: number } | null {
  if (!enabled(s.ops.settings, "bus-factor")) return null;
  const rows = risksOf(ctxOf(d, { ...s, role: "gm" }, t));
  return { single: rows.filter((r) => r.level !== "thin").length,
    total: rows.length };
}
